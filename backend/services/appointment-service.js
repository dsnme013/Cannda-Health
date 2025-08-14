import getDB from '../config/database.js';
import getRedis from '../config/redis.js';
import sgMail from '@sendgrid/mail';
import { v4 as uuidv4 } from 'uuid';

export class AppointmentService {
  constructor() {
    this.db = getDB();
    this.redis = getRedis();
    
    if (process.env.SENDGRID_API_KEY) {
      sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    }
  }

  async getAvailableSlots(clinicId, date, type = 'all', physicianId = null) {
    // Get clinic hours
    const clinic = await this.db`
      SELECT hours, name, address
      FROM clinics
      WHERE id = ${clinicId}
    `.then(rows => rows[0]);

    if (!clinic) {
      throw new Error('Clinic not found');
    }

    // Get existing appointments for the date
    let appointmentQuery = this.db`
      SELECT appointment_time, duration_minutes
      FROM appointments
      WHERE clinic_id = ${clinicId}
        AND appointment_date = ${date}
        AND status NOT IN ('cancelled')
    `;

    if (physicianId) {
      appointmentQuery = this.db`
        SELECT appointment_time, duration_minutes
        FROM appointments
        WHERE clinic_id = ${clinicId}
          AND physician_id = ${physicianId}
          AND appointment_date = ${date}
          AND status NOT IN ('cancelled')
      `;
    }

    const existingAppointments = await appointmentQuery;

    // Generate time slots
    const dayOfWeek = new Date(date).toLocaleDateString('en-US', { 
      weekday: 'long' 
    }).toLowerCase();
    
    const clinicHours = clinic.hours[dayOfWeek];
    
    if (!clinicHours || clinicHours.closed) {
      return [];
    }

    const slots = [];
    const slotDuration = 15; // 15-minute slots
    
    const [openHour, openMinute] = clinicHours.open.split(':').map(Number);
    const [closeHour, closeMinute] = clinicHours.close.split(':').map(Number);
    
    const startTime = new Date(date);
    startTime.setHours(openHour, openMinute, 0, 0);
    
    const endTime = new Date(date);
    endTime.setHours(closeHour, closeMinute, 0, 0);

    const currentTime = new Date(startTime);
    
    while (currentTime < endTime) {
      const timeStr = currentTime.toTimeString().slice(0, 5);
      
      // Check if slot is taken
      const isTaken = existingAppointments.some(apt => {
        const aptTime = apt.appointment_time;
        const aptDuration = apt.duration_minutes || 15;
        
        const aptStart = new Date(`${date} ${aptTime}`);
        const aptEnd = new Date(aptStart.getTime() + aptDuration * 60000);
        
        return currentTime >= aptStart && currentTime < aptEnd;
      });

      if (!isTaken) {
        // Check if this slot is valid for the appointment type
        let isValidForType = true;
        
        if (type === 'virtual' && !clinic.offers_virtual) {
          isValidForType = false;
        }
        
        if (type === 'walk-in' && !clinic.walk_in_available) {
          isValidForType = false;
        }

        if (isValidForType) {
          slots.push({
            time: timeStr,
            available: true,
            type: type
          });
        }
      }
      
      currentTime.setMinutes(currentTime.getMinutes() + slotDuration);
    }

    return slots;
  }

  async bookAppointment(appointmentData) {
    const {
      clinicId,
      physicianId,
      patientInfo,
      appointmentDate,
      appointmentTime,
      appointmentType,
      reason,
      duration = 15
    } = appointmentData;

    // Check if slot is still available
    const slots = await this.getAvailableSlots(
      clinicId,
      appointmentDate,
      appointmentType,
      physicianId
    );
    
    const isAvailable = slots.some(slot => slot.time === appointmentTime);
    
    if (!isAvailable) {
      throw new Error('SLOT_NOT_AVAILABLE');
    }

    // Generate confirmation code
    const confirmationCode = Math.random().toString(36).substring(2, 8).toUpperCase();

    // Create appointment
    const appointment = await this.db`
      INSERT INTO appointments (
        id,
        clinic_id,
        physician_id,
        patient_name,
        patient_email,
        patient_phone,
        patient_health_number,
        patient_date_of_birth,
        appointment_type,
        appointment_date,
        appointment_time,
        duration_minutes,
        reason_for_visit,
        confirmation_code,
        status
      ) VALUES (
        ${uuidv4()},
        ${clinicId},
        ${physicianId},
        ${patientInfo.name},
        ${patientInfo.email},
        ${patientInfo.phone},
        ${patientInfo.healthNumber || null},
        ${patientInfo.dateOfBirth || null},
        ${appointmentType},
        ${appointmentDate},
        ${appointmentTime},
        ${duration},
        ${reason},
        ${confirmationCode},
        'confirmed'
      )
      RETURNING *
    `.then(rows => rows[0]);

    // Send confirmation email
    if (process.env.SENDGRID_API_KEY) {
      await this.sendConfirmationEmail(appointment);
    }

    return appointment;
  }

  async sendConfirmationEmail(appointment) {
    const clinic = await this.db`
      SELECT name, address, phone
      FROM clinics
      WHERE id = ${appointment.clinic_id}
    `.then(rows => rows[0]);

    const msg = {
      to: appointment.patient_email,
      from: process.env.EMAIL_FROM || 'noreply@healthcare.com',
      subject: 'Appointment Confirmation',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Appointment Confirmation</h2>
          <p>Dear ${appointment.patient_name},</p>
          <p>Your appointment has been confirmed with the following details:</p>
          
          <div style="background: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <p><strong>Confirmation Code:</strong> ${appointment.confirmation_code}</p>
            <p><strong>Clinic:</strong> ${clinic.name}</p>
            <p><strong>Address:</strong> ${clinic.address}</p>
            <p><strong>Date:</strong> ${new Date(appointment.appointment_date).toLocaleDateString()}</p>
            <p><strong>Time:</strong> ${appointment.appointment_time}</p>
            <p><strong>Type:</strong> ${appointment.appointment_type}</p>
          </div>
          
          <p><strong>Important:</strong></p>
          <ul>
            <li>Please arrive 15 minutes early for check-in</li>
            <li>Bring your health card and photo ID</li>
            <li>If you need to cancel or reschedule, please call ${clinic.phone}</li>
          </ul>
          
          <p>Thank you for choosing our healthcare services.</p>
        </div>
      `
    };

    try {
      await sgMail.send(msg);
    } catch (error) {
      console.error('Failed to send confirmation email:', error);
    }
  }

  async getByConfirmationCode(code) {
    const appointment = await this.db`
      SELECT a.*, c.name as clinic_name, c.address as clinic_address
      FROM appointments a
      JOIN clinics c ON c.id = a.clinic_id
      WHERE a.confirmation_code = ${code}
    `.then(rows => rows[0]);

    return appointment;
  }

  async cancelAppointment(id, reason = null) {
    const appointment = await this.db`
      UPDATE appointments
      SET 
        status = 'cancelled',
        cancelled_at = NOW(),
        notes = COALESCE(notes || E'\n', '') || ${reason || 'Cancelled by patient'}
      WHERE id = ${id}
      RETURNING *
    `.then(rows => rows[0]);

    if (appointment && process.env.SENDGRID_API_KEY) {
      await this.sendCancellationEmail(appointment);
    }

    return appointment;
  }

  async rescheduleAppointment(id, newDate, newTime) {
    // Get current appointment
    const current = await this.db`
      SELECT * FROM appointments
      WHERE id = ${id}
    `.then(rows => rows[0]);

    if (!current) {
      return null;
    }

    // Check if new slot is available
    const slots = await this.getAvailableSlots(
      current.clinic_id,
      newDate,
      current.appointment_type,
      current.physician_id
    );
    
    const isAvailable = slots.some(slot => slot.time === newTime);
    
    if (!isAvailable) {
      throw new Error('SLOT_NOT_AVAILABLE');
    }

    // Update appointment
    const updated = await this.db`
      UPDATE appointments
      SET 
        appointment_date = ${newDate},
        appointment_time = ${newTime},
        updated_at = NOW(),
        notes = COALESCE(notes || E'\n', '') || ${`Rescheduled from ${current.appointment_date} ${current.appointment_time}`}
      WHERE id = ${id}
      RETURNING *
    `.then(rows => rows[0]);

    if (updated && process.env.SENDGRID_API_KEY) {
      await this.sendRescheduleEmail(updated);
    }

    return updated;
  }

  async sendCancellationEmail(appointment) {
    // Implementation for cancellation email
  }

  async sendRescheduleEmail(appointment) {
    // Implementation for reschedule email
  }
}
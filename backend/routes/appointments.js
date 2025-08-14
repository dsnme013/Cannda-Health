import { AppointmentService } from '../services/appointment-service.js';
import { validateAppointment } from '../middleware/validation.js';

export default async function appointmentRoutes(fastify, options) {
  const appointmentService = new AppointmentService();

  // Get available time slots
  fastify.get('/appointments/slots', async (request, reply) => {
    const { clinicId, date, type = 'all', physicianId } = request.query;
    
    if (!clinicId || !date) {
      return reply.code(400).send({ 
        error: 'Clinic ID and date are required' 
      });
    }

    try {
      const slots = await appointmentService.getAvailableSlots(
        clinicId,
        date,
        type,
        physicianId
      );
      return slots;
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to fetch available slots' });
    }
  });

  // Book appointment
  fastify.post('/appointments', {
    preHandler: [validateAppointment]
  }, async (request, reply) => {
    try {
      const appointment = await appointmentService.bookAppointment(request.body);
      
      reply.code(201).send({
        success: true,
        appointment,
        message: 'Appointment booked successfully'
      });
    } catch (error) {
      fastify.log.error(error);
      
      if (error.message === 'SLOT_NOT_AVAILABLE') {
        return reply.code(409).send({ 
          error: 'Selected time slot is no longer available' 
        });
      }
      
      reply.code(500).send({ error: 'Failed to book appointment' });
    }
  });

  // Get appointment by confirmation code
  fastify.get('/appointments/confirm/:code', async (request, reply) => {
    const { code } = request.params;
    
    try {
      const appointment = await appointmentService.getByConfirmationCode(code);
      
      if (!appointment) {
        return reply.code(404).send({ error: 'Appointment not found' });
      }
      
      return appointment;
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to fetch appointment' });
    }
  });

  // Cancel appointment
  fastify.post('/appointments/:id/cancel', async (request, reply) => {
    const { id } = request.params;
    const { reason } = request.body;
    
    try {
      const cancelled = await appointmentService.cancelAppointment(id, reason);
      
      if (!cancelled) {
        return reply.code(404).send({ error: 'Appointment not found' });
      }
      
      return {
        success: true,
        message: 'Appointment cancelled successfully'
      };
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to cancel appointment' });
    }
  });

  // Reschedule appointment
  fastify.post('/appointments/:id/reschedule', async (request, reply) => {
    const { id } = request.params;
    const { date, time } = request.body;
    
    if (!date || !time) {
      return reply.code(400).send({ 
        error: 'New date and time are required' 
      });
    }
    
    try {
      const rescheduled = await appointmentService.rescheduleAppointment(
        id,
        date,
        time
      );
      
      if (!rescheduled) {
        return reply.code(404).send({ error: 'Appointment not found' });
      }
      
      return {
        success: true,
        appointment: rescheduled,
        message: 'Appointment rescheduled successfully'
      };
    } catch (error) {
      fastify.log.error(error);
      
      if (error.message === 'SLOT_NOT_AVAILABLE') {
        return reply.code(409).send({ 
          error: 'Selected time slot is not available' 
        });
      }
      
      reply.code(500).send({ error: 'Failed to reschedule appointment' });
    }
  });
}
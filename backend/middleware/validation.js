import Joi from 'joi';

// Search parameters validation
export const validateSearchParams = async (request, reply) => {
  const schema = Joi.object({
    lat: Joi.number().min(-90).max(90).required(),
    lng: Joi.number().min(-180).max(180).required(),
    radius: Joi.number().min(1).max(100).default(10),
    page: Joi.number().min(1).default(1),
    limit: Joi.number().min(1).max(100).default(20),
    acceptingNewPatients: Joi.boolean(),
    virtualAppointments: Joi.boolean(),
    walkInAvailable: Joi.boolean(),
    wheelchairAccess: Joi.boolean(),
    openAfterHours: Joi.boolean(),
    languages: Joi.array().items(Joi.string()),
    specialties: Joi.array().items(Joi.string())
  });

  try {
    const validated = await schema.validateAsync(request.query);
    request.query = validated;
  } catch (error) {
    reply.code(400).send({
      error: 'Validation error',
      details: error.details.map(d => d.message)
    });
  }
};

// Appointment validation
export const validateAppointment = async (request, reply) => {
  const schema = Joi.object({
    clinicId: Joi.string().uuid().required(),
    physicianId: Joi.string().uuid().allow(null),
    patientInfo: Joi.object({
      name: Joi.string().min(2).max(100).required(),
      email: Joi.string().email().required(),
      phone: Joi.string().pattern(/^[0-9-+() ]+$/).required(),
      healthNumber: Joi.string().optional(),
      dateOfBirth: Joi.date().max('now').optional()
    }).required(),
    appointmentDate: Joi.date().min('now').required(),
    appointmentTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
    appointmentType: Joi.string().valid('walk-in', 'virtual', 'in-person').required(),
    reason: Joi.string().max(500).required(),
    duration: Joi.number().min(15).max(60).default(15)
  });

  try {
    const validated = await schema.validateAsync(request.body);
    request.body = validated;
  } catch (error) {
    reply.code(400).send({
      error: 'Validation error',
      details: error.details.map(d => d.message)
    });
  }
};
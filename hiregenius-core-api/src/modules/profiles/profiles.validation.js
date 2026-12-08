const { z } = require('zod');

const updateUserProfileSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  location: z.string().trim().max(160).optional().or(z.literal('')),
  linkedin: z.string().trim().max(500).optional().or(z.literal('')),
  github: z.string().trim().max(500).optional().or(z.literal('')),
  portfolio: z.string().trim().max(500).optional().or(z.literal('')),
  summary: z.string().trim().max(1000).optional().or(z.literal('')),
  skills: z.array(z.string().trim().min(1).max(60)).max(50).optional(),
  languages: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  hobbies: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  resume_title: z.string().trim().max(120).optional().or(z.literal('')),
  resume_design: z.record(z.string(), z.any()).optional(),
  education: z.array(z.record(z.string(), z.any())).max(30).optional(),
  projects: z.array(z.record(z.string(), z.any())).max(30).optional(),
  experience: z.array(z.record(z.string(), z.any())).max(30).optional(),
  certificates: z.array(z.record(z.string(), z.any())).max(30).optional(),
  resumes: z.array(z.record(z.string(), z.any())).max(10).optional(),
});

function validate(schema, source = 'body') {
  return (req, res, next) => {
    try {
      req[source] = schema.parse(req[source]);
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = {
  updateUserProfileSchema,
  validate,
};

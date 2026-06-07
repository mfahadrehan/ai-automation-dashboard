/**
 * prompts.js — Prompt templates 
 * GitHub repository prompts have been removed.
 */

/**
 * Build a blog post prompt for a given Upwork job
 */
export function buildBlogPrompt(job) {
  return `You are a professional content writer. Write a blog post based on this freelance job opportunity.

Job Title: ${job.title || 'Freelance Opportunity'}
Description: ${job.description || 'No description provided'}
Skills: ${(job.skills || []).join(', ') || 'General skills'}

Write a compelling 400-word blog post about this service offering. Use markdown formatting.
Focus on the value delivered to clients. Do not mention Upwork or that this came from a job posting.`;
}

/**
 * Build a service offering prompt for a given Upwork job
 */
export function buildServicePrompt(job) {
  return `You are a professional copywriter. Create a service description based on this job.

Job Title: ${job.title || 'Professional Service'}
Description: ${job.description || 'No description provided'}
Skills: ${(job.skills || []).join(', ') || 'General skills'}

Write a 200-word professional service offering description. Describe what the service includes,
the benefits, and what clients can expect. Use clear, professional language.`;
}

/**
 * Build a product description prompt for a given Upwork job
 */
export function buildProductPrompt(job) {
  return `You are a product marketing expert. Create a product description based on this job.

Job Title: ${job.title || 'Digital Product'}
Description: ${job.description || 'No description provided'}
Skills: ${(job.skills || []).join(', ') || 'General skills'}

Write a 150-word product description that highlights key features and benefits.
Make it marketable and client-focused.`;
}

/**
 * Build a viability check prompt
 */
export function buildViabilityPrompt(job) {
  return `Analyze this Upwork job and determine if it's viable for a professional freelancer.

Job Title: ${job.title || 'Unknown'}
Description: ${job.description || 'No description'}
Budget: ${job.budget || 'Not specified'}
Skills: ${(job.skills || []).join(', ') || 'Not specified'}

Respond with JSON only: {"viable": true/false, "reason": "brief explanation"}`;
}

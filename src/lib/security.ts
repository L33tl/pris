/**
 * Security utilities for MediConnect application
 * Provides input validation, sanitization, and security checks
 */

// Input sanitization
export function sanitizeInput(input: string): string {
  if (typeof input !== 'string') return ''
  
  return input
    .replace(/[<>]/g, '') // Remove HTML tags
    .replace(/[&'"`]/g, '') // Remove dangerous characters
    .trim()
    .substring(0, 10000) // Limit length
}

export function sanitizeHtml(input: string): string {
  if (typeof input !== 'string') return ''
  
  // Basic HTML sanitization - in production, use a library like DOMPurify
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
    .replace(/on\w+="[^"]*"/g, '') // Remove event handlers
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .trim()
}

// Validation functions
export function validateEmail(email: string): { isValid: boolean; message?: string } {
  if (!email) {
    return { isValid: false, message: 'Email is required' }
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return { isValid: false, message: 'Please enter a valid email address' }
  }
  
  return { isValid: true }
}

export function validatePassword(password: string): { isValid: boolean; message?: string } {
  if (!password) {
    return { isValid: false, message: 'Password is required' }
  }
  
  if (password.length < 8) {
    return { isValid: false, message: 'Password must be at least 8 characters long' }
  }
  
  if (!/[A-Z]/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one uppercase letter' }
  }
  
  if (!/[a-z]/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one lowercase letter' }
  }
  
  if (!/\d/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one number' }
  }
  
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one special character' }
  }
  
  return { isValid: true }
}

export function validatePhone(phone: string): { isValid: boolean; message?: string } {
  if (!phone) {
    return { isValid: false, message: 'Phone number is required' }
  }
  
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/
  if (!phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''))) {
    return { isValid: false, message: 'Please enter a valid phone number' }
  }
  
  return { isValid: true }
}

export function validateDate(date: string): { isValid: boolean; message?: string } {
  if (!date) {
    return { isValid: false, message: 'Date is required' }
  }
  
  const dateObj = new Date(date)
  if (isNaN(dateObj.getTime())) {
    return { isValid: false, message: 'Please enter a valid date' }
  }
  
  // Check if date is in the future (for birth dates, should be in the past)
  if (dateObj > new Date()) {
    return { isValid: false, message: 'Date cannot be in the future' }
  }
  
  return { isValid: true }
}

export function validateMedicalRecordContent(content: any, recordType: string): { isValid: boolean; message?: string } {
  if (!content || typeof content !== 'object') {
    return { isValid: false, message: 'Record content is required' }
  }
  
  // Type-specific validation
  switch (recordType) {
    case 'diagnosis':
      if (!content.icd10 || !content.description) {
        return { isValid: false, message: 'ICD10 code and description are required for diagnosis' }
      }
      break
      
    case 'lab_result':
      if (!content.test_name || !content.results || !Array.isArray(content.results)) {
        return { isValid: false, message: 'Test name and results are required for lab results' }
      }
      break
      
    case 'prescription':
      if (!content.medication || !content.dosage || !content.frequency) {
        return { isValid: false, message: 'Medication, dosage, and frequency are required for prescriptions' }
      }
      break
      
    case 'imaging':
      if (!content.modality || !content.body_part || !content.findings) {
        return { isValid: false, message: 'Modality, body part, and findings are required for imaging' }
      }
      break
      
    case 'visit_note':
      if (!content.chief_complaint || !content.assessment) {
        return { isValid: false, message: 'Chief complaint and assessment are required for visit notes' }
      }
      break
  }
  
  return { isValid: true }
}

// Security checks
export function checkXSS(input: string): boolean {
  const xssPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /eval\(/i,
    /alert\(/i,
    /document\./i,
    /window\./i,
    /<iframe/i,
    /<embed/i,
    /<object/i
  ]
  
  return !xssPatterns.some(pattern => pattern.test(input))
}

export function checkSQLInjection(input: string): boolean {
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|CREATE|EXEC)\b)/i,
    /(\b(OR|AND)\b\s+\d+\s*=\s*\d+)/i,
    /(--|\/\*|\*\/|;)/,
    /(\b(WAITFOR|DELAY)\b)/i
  ]
  
  return !sqlPatterns.some(pattern => pattern.test(input))
}

// Rate limiting simulation (client-side)
export class RateLimiter {
  private attempts: Map<string, { count: number; timestamp: number }> = new Map()
  private readonly maxAttempts: number
  private readonly timeWindow: number // in milliseconds
  
  constructor(maxAttempts: number = 5, timeWindow: number = 15 * 60 * 1000) {
    this.maxAttempts = maxAttempts
    this.timeWindow = timeWindow
  }
  
  check(key: string): { allowed: boolean; remaining: number; resetIn: number } {
    const now = Date.now()
    const attempt = this.attempts.get(key)
    
    if (!attempt) {
      this.attempts.set(key, { count: 1, timestamp: now })
      return { allowed: true, remaining: this.maxAttempts - 1, resetIn: this.timeWindow }
    }
    
    // Reset if time window has passed
    if (now - attempt.timestamp > this.timeWindow) {
      this.attempts.set(key, { count: 1, timestamp: now })
      return { allowed: true, remaining: this.maxAttempts - 1, resetIn: this.timeWindow }
    }
    
    // Check if max attempts reached
    if (attempt.count >= this.maxAttempts) {
      const resetIn = this.timeWindow - (now - attempt.timestamp)
      return { allowed: false, remaining: 0, resetIn }
    }
    
    // Increment attempt count
    attempt.count++
    this.attempts.set(key, attempt)
    
    return { 
      allowed: true, 
      remaining: this.maxAttempts - attempt.count, 
      resetIn: this.timeWindow - (now - attempt.timestamp)
    }
  }
  
  reset(key: string): void {
    this.attempts.delete(key)
  }
}

// Data encryption helper (client-side, for demonstration)
// Note: In production, encryption should be handled server-side
export function encryptData(data: string, key: string): string {
  // This is a simple demonstration - in production, use Web Crypto API
  try {
    return btoa(encodeURIComponent(data + key)).split('').reverse().join('')
  } catch {
    return data
  }
}

export function decryptData(encrypted: string, key: string): string {
  try {
    const reversed = encrypted.split('').reverse().join('')
    return decodeURIComponent(atob(reversed)).replace(key, '')
  } catch {
    return encrypted
  }
}

// Audit logging helper
export function logSecurityEvent(event: string, userId?: string, details?: any): void {
  const timestamp = new Date().toISOString()
  const eventData = {
    timestamp,
    event,
    userId,
    userAgent: navigator.userAgent,
    details: typeof details === 'object' ? JSON.stringify(details) : details
  }
  
  console.log('[SECURITY EVENT]', eventData)
  
  // In production, send to security monitoring service
  // Example: sendToMonitoringService(eventData)
}

// CSRF token generation (client-side simulation)
export function generateCSRFToken(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
}

// Input validation for file uploads
export function validateFileUpload(file: File, allowedTypes: string[], maxSizeMB: number = 10): { isValid: boolean; message?: string } {
  if (!file) {
    return { isValid: false, message: 'No file selected' }
  }
  
  // Check file type
  const fileType = file.type || file.name.split('.').pop()?.toLowerCase()
  if (!allowedTypes.some(type => fileType?.includes(type))) {
    return { isValid: false, message: `File type not allowed. Allowed types: ${allowedTypes.join(', ')}` }
  }
  
  // Check file size
  const maxSizeBytes = maxSizeMB * 1024 * 1024
  if (file.size > maxSizeBytes) {
    return { isValid: false, message: `File too large. Maximum size: ${maxSizeMB}MB` }
  }
  
  // Check file name for malicious patterns
  const fileName = file.name.toLowerCase()
  const maliciousPatterns = ['.exe', '.bat', '.cmd', '.sh', '.php', '.asp', '.aspx', '.jsp']
  if (maliciousPatterns.some(pattern => fileName.endsWith(pattern))) {
    return { isValid: false, message: 'File type not allowed for security reasons' }
  }
  
  return { isValid: true }
}
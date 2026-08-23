'use server'

import { headers } from 'next/headers'
import { repository } from '@/lib/data'
import { getMailer } from '@/lib/email'
import { env } from '@/lib/env'
import { audit } from '@/lib/audit'
import { rateLimit } from '@/lib/rate-limit'
import { enquirySchema, fieldErrors, type FormState } from '@/lib/validation'

export async function submitEnquiry(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const requestHeaders = await headers()
  const ip = requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  const limit = rateLimit(`enquiry:${ip}`, 5, 60 * 60 * 1000)
  if (!limit.allowed) {
    return {
      status: 'error',
      message: 'That is several messages in a short time. Please try again later.',
    }
  }

  const parsed = enquirySchema.safeParse({
    parentName: formData.get('parentName'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    studentAge: formData.get('studentAge'),
    yearGroup: formData.get('yearGroup'),
    programme: formData.get('programme'),
    message: formData.get('message'),
  })

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Some details need another look — see the messages below.',
      errors: fieldErrors(parsed.error),
    }
  }

  const enquiry = await repository.createEnquiry(parsed.data)

  await getMailer().send({
    to: env.enquiryToEmail,
    subject: `Enquiry from ${parsed.data.parentName}`,
    body: [
      `From: ${parsed.data.parentName} <${parsed.data.email}>`,
      parsed.data.phone ? `Phone: ${parsed.data.phone}` : null,
      parsed.data.studentAge ? `Student age: ${parsed.data.studentAge}` : null,
      parsed.data.programme ? `Interested in: ${parsed.data.programme}` : null,
      '',
      parsed.data.message,
    ]
      .filter((line) => line !== null)
      .join('\n'),
  })

  await audit('ENQUIRY_CREATED', { subject: enquiry.id })

  return {
    status: 'success',
    message: 'Thank you — your message has arrived.',
    detail:
      'We normally reply within one working day. If it is urgent, say so in a follow-up and we will move it up.',
  }
}

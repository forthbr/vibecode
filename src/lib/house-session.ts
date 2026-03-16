import 'server-only'

import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

const HOUSE_ACCESS_COOKIE = 'casa_house_access'
const HOUSE_SESSION_COOKIE = 'casa_house_session'

type HouseAccessPayload = {
  houseId: string
  code: string
}

type HouseSessionPayload = {
  houseId: string
  residentId: string
}

function getSecret() {
  const secret = process.env.HOUSE_SESSION_SECRET
  if (!secret) {
    throw new Error('HOUSE_SESSION_SECRET não definido.')
  }
  return secret
}

function sign(value: string) {
  return createHmac('sha256', getSecret()).update(value).digest('base64url')
}

function encode(payload: HouseAccessPayload | HouseSessionPayload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = sign(body)
  return `${body}.${signature}`
}

function decode<T>(token: string | undefined): T | null {
  if (!token) return null

  const [body, signature] = token.split('.')
  if (!body || !signature) return null

  const expectedSignature = sign(body)
  const provided = Buffer.from(signature)
  const expected = Buffer.from(expectedSignature)

  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return null
  }

  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T
  } catch {
    return null
  }
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  }
}

export async function setHouseAccessCookie(payload: HouseAccessPayload) {
  const store = await cookies()
  store.set(HOUSE_ACCESS_COOKIE, encode(payload), cookieOptions())
}

export async function getHouseAccessCookie() {
  const store = await cookies()
  return decode<HouseAccessPayload>(store.get(HOUSE_ACCESS_COOKIE)?.value)
}

export async function clearHouseAccessCookie() {
  const store = await cookies()
  store.delete(HOUSE_ACCESS_COOKIE)
}

export async function setHouseSessionCookie(payload: HouseSessionPayload) {
  const store = await cookies()
  store.set(HOUSE_SESSION_COOKIE, encode(payload), cookieOptions())
}

export async function getHouseSessionCookie() {
  const store = await cookies()
  return decode<HouseSessionPayload>(store.get(HOUSE_SESSION_COOKIE)?.value)
}

export async function clearHouseSessionCookie() {
  const store = await cookies()
  store.delete(HOUSE_SESSION_COOKIE)
}

export async function clearAllHouseCookies() {
  await clearHouseAccessCookie()
  await clearHouseSessionCookie()
}

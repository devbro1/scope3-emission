import { describe, test, expect, beforeAll } from 'bun:test'
import request from 'supertest'
import { app } from '../server'

describe('Emissions API', () => {
  describe('GET /emissions/day', () => {
    test('should return 400 when domain is missing', async () => {
      const response = await request(app).get('/emissions/day').query({
        date: '2025-11-02',
      })

      expect(response.status).toBe(400)
      expect(response.body).toHaveProperty('error', 'Validation error')
      expect(response.body.details).toBeDefined()
    })

    test('should return 400 when date is missing', async () => {
      const response = await request(app).get('/emissions/day').query({
        domain: 'yahoo.com',
      })

      expect(response.status).toBe(400)
      expect(response.body).toHaveProperty('error', 'Validation error')
    })

    test('should return 400 when domain is invalid', async () => {
      const response = await request(app).get('/emissions/day').query({
        domain: 'invalid-domain-xyz.com',
        date: '2025-11-02',
      })

      expect(response.status).toBe(400)
      expect(response.body).toHaveProperty('error', 'Validation error')
      const domainError = response.body.details.find(
        (d: any) => d.field === 'domain'
      )
      expect(domainError).toBeDefined()
      expect(domainError.message).toContain('not in the list of valid domains')
    })

    test('should return 400 when date format is invalid', async () => {
      const response = await request(app).get('/emissions/day').query({
        domain: 'yahoo.com',
        date: '11-02-2025', // Wrong format
      })

      expect(response.status).toBe(400)
      expect(response.body).toHaveProperty('error', 'Validation error')
      const dateError = response.body.details.find((d: any) => d.field === 'date')
      expect(dateError).toBeDefined()
      expect(dateError.message).toContain('YYYY-MM-DD')
    })

    test('should return 400 when date is invalid', async () => {
      const response = await request(app).get('/emissions/day').query({
        domain: 'yahoo.com',
        date: '2025-13-45', // Invalid date
      })

      expect(response.status).toBe(400)
      expect(response.body).toHaveProperty('error', 'Validation error')
    })

    test('should accept valid domain and date', async () => {
      const response = await request(app).get('/emissions/day').query({
        domain: 'yahoo.com',
        date: '2025-11-02',
      })

      // Should not return 400 validation error
      expect(response.status).not.toBe(400)
      
      // Will return 404, 500, or 200 depending on API availability
      // but validation passed
      expect([200, 404, 500]).toContain(response.status)
    })

    test('should validate other valid domains from the list', async () => {
      const validDomains = ['nytimes.com', 'msn.com', 'espn.com', 'ebay.com']

      for (const domain of validDomains) {
        const response = await request(app).get('/emissions/day').query({
          domain,
          date: '2025-11-02',
        })

        // Validation should pass (not return 400)
        expect(response.status).not.toBe(400)
      }
    })
  })

  describe('GET /emissions/week', () => {
    test('should return week emissions data', async () => {
      const response = await request(app).get('/emissions/week')

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('domain')
      expect(response.body).toHaveProperty('dates')
      expect(response.body).toHaveProperty('totalEmissions')
      expect(response.body).toHaveProperty('high')
      expect(response.body).toHaveProperty('low')
    })
  })

  describe('GET /emissions/month', () => {
    test('should return month emissions data', async () => {
      const response = await request(app).get('/emissions/month')

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('domain')
      expect(response.body).toHaveProperty('month')
    })
  })
})

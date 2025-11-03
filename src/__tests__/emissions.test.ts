import { describe, test, expect, beforeAll } from 'bun:test'
import request from 'supertest'
import { app } from '../server'

describe('Emissions API', () => {
  describe('GET /emissions/day', () => {
    test('should return 422 when domain is missing', async () => {
      const response = await request(app).get('/emissions/day').query({
        date: '2025-11-02',
      })

      expect(response.status).toBe(422)
      expect(response.body).toHaveProperty('error', 'Validation error')
      expect(response.body.details).toBeDefined()
    })

    test('should return 422 when date is missing', async () => {
      const response = await request(app).get('/emissions/day').query({
        domain: 'yahoo.com',
      })

      expect(response.status).toBe(422)
      expect(response.body).toHaveProperty('error', 'Validation error')
    })

    test('should return 422 when domain is invalid', async () => {
      const response = await request(app).get('/emissions/day').query({
        domain: 'invalid-domain-xyz.com',
        date: '2025-11-02',
      })

      expect(response.status).toBe(422)
      expect(response.body).toHaveProperty('error', 'Validation error')
      const domainError = response.body.details.find(
        (d: any) => d.field === 'domain'
      )
      expect(domainError).toBeDefined()
      expect(domainError.message).toContain('not in the list of valid domains')
    })

    test('should return 422 when date format is invalid', async () => {
      const response = await request(app).get('/emissions/day').query({
        domain: 'yahoo.com',
        date: '11-02-2025', // Wrong format
      })

      expect(response.status).toBe(422)
      expect(response.body).toHaveProperty('error', 'Validation error')
      const dateError = response.body.details.find((d: any) => d.field === 'date')
      expect(dateError).toBeDefined()
      expect(dateError.message).toContain('YYYY-MM-DD')
    })

    test('should return 422 when date is invalid', async () => {
      const response = await request(app).get('/emissions/day').query({
        domain: 'yahoo.com',
        date: '2025-13-45', // Invalid date
      })

      expect(response.status).toBe(422)
      expect(response.body).toHaveProperty('error', 'Validation error')
    })

    test('should accept valid domain and date', async () => {
      const response = await request(app).get('/emissions/day').query({
        domain: 'yahoo.com',
        date: '2025-11-01',
      })
      
      expect(response.status).toBe(200)
    })

    test('should validate other valid domains from the list', async () => {
      const validDomains = ['nytimes.com', 'msn.com', 'espn.com', 'ebay.com']

      for (const domain of validDomains) {
        const response = await request(app).get('/emissions/day').query({
          domain,
          date: '2025-11-01',
        })

        console.log(response.body);
        expect(response.status).toBe(200)
      }
    })
  })

  describe('GET /emissions/week', () => {
    test('should return week emissions data', async () => {
      const response = await request(app).get('/emissions/week?domain=yahoo.com&date=2025-01-01')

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
      const response = await request(app).get('/emissions/month?domain=yahoo.com&date=2020-02')


      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('domain')
      expect(response.body).toHaveProperty('month')
    })
  })
})

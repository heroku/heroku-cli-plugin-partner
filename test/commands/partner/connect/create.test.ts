import {runCommand} from '@heroku-cli/test-utils'
import nock from 'nock'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {
  afterEach, beforeEach, describe, expect, it,
} from 'vitest'

import Cmd from '../../../../src/commands/partner/connect/create.js'
import {partnerConnectInfo, partnerConnectInfoWithoutOptionalFields} from '../../../helpers/fixtures.js'

const PARTNER_CONNECT_ACCEPT_HEADER = 'application/vnd.heroku+json; version=3.partner'

describe('partner:connect:create', () => {
  let api: nock.Scope
  const {env} = process
  const testDir = path.dirname(fileURLToPath(import.meta.url))
  const logoFixture = path.join(testDir, '../../../fixtures/logo.png')

  beforeEach(() => {
    process.env = {}
    api = nock('https://api.heroku.com')
  })

  afterEach(() => {
    process.env = env
    nock.cleanAll()
  })

  describe('when creating partner connect integration', () => {
    it('creates partner connect integration with multipart/form-data', async () => {
      const slug = 'test-integration'
      const team = 'test-team'
      const isvName = 'Test ISV'
      const description = 'Test description'
      const contactEmail = 'test@example.com'

      api
        .post('/partner/connect')
        .matchHeader('accept', PARTNER_CONNECT_ACCEPT_HEADER)
        .matchHeader('content-type', /multipart\/form-data/)
        .reply(201, partnerConnectInfo)

      const {stderr, stdout} = await runCommand(Cmd, [
        slug,
        '--team',
        team,
        '--isv-name',
        isvName,
        '--description',
        description,
        '--contact-email',
        contactEmail,
      ])

      expect(stdout).toContain('Created partner integration')
      expect(stdout).toContain('Slug')
      expect(stdout).toContain(partnerConnectInfo.slug)
      expect(stdout).toContain('Partner Integration')
      expect(stdout).toContain(partnerConnectInfo.name)
      expect(stderr).toBe('')
    })

    it('creates partner connect integration with JSON output', async () => {
      const slug = 'test-integration'
      const team = 'test-team'
      const isvName = 'Test ISV'
      const description = 'Test description'
      const contactEmail = 'test@example.com'

      api
        .post('/partner/connect')
        .matchHeader('accept', PARTNER_CONNECT_ACCEPT_HEADER)
        .matchHeader('content-type', /multipart\/form-data/)
        .reply(201, partnerConnectInfo)

      const {stderr, stdout} = await runCommand(Cmd, [
        slug,
        '--team',
        team,
        '--isv-name',
        isvName,
        '--description',
        description,
        '--contact-email',
        contactEmail,
        '--json',
      ])

      expect(JSON.parse(stdout)).toStrictEqual(partnerConnectInfo)
      expect(stderr).toBe('')
    })

    it('creates partner connect and shows none for optional fields not provided', async () => {
      const slug = 'test-integration'
      const team = 'test-team'
      const isvName = 'Test ISV'

      api
        .post('/partner/connect')
        .matchHeader('accept', PARTNER_CONNECT_ACCEPT_HEADER)
        .matchHeader('content-type', /multipart\/form-data/)
        .reply(201, partnerConnectInfoWithoutOptionalFields)

      const {stderr, stdout} = await runCommand(Cmd, [
        slug,
        '--team',
        team,
        '--isv-name',
        isvName,
      ])

      expect(stdout).toMatch(/Description:\s+none/)
      expect(stdout).toMatch(/Documentation URL:\s+none/)
      expect(stdout).toMatch(/Contact Email:\s+none/)
      expect(stdout).toMatch(/Logo URL:\s+none/)
      expect(stdout).toMatch(/Status:\s+none/)
      expect(stdout).toMatch(/Created At:\s+none/)
      expect(stderr).toBe('')
    })

    it('uploads logo file when provided', async () => {
      const slug = 'test-integration'
      const team = 'test-team'
      const isvName = 'Test ISV'

      api
        .post('/partner/connect')
        .matchHeader('accept', PARTNER_CONNECT_ACCEPT_HEADER)
        .matchHeader('content-type', /multipart\/form-data/)
        .reply(201, {
          ...partnerConnectInfo,
          logo_url: 'https://example.com/logo.png',
        })

      const {stderr, stdout} = await runCommand(Cmd, [slug, '--team', team, '--isv-name', isvName, '--logo-file', logoFixture])

      expect(stdout).toContain('Created partner integration')
      expect(stdout).toContain('Logo URL')
      expect(stderr).toBe('')
    })

    it('validates logo file exists', async () => {
      const slug = 'test-integration'
      const team = 'test-team'
      const isvName = 'Test ISV'
      const logoFile = '/tmp/nonexistent-' + Date.now() + '.png'

      const {error} = await runCommand(Cmd, [slug, '--team', team, '--isv-name', isvName, '--logo-file', logoFile], undefined, {print: true})
      expect(error?.message).toContain("We can't find the logo file")
    })

    it('handles API errors with specific error message', async () => {
      const slug = 'test-integration'
      const team = 'test-team'
      const isvName = 'Test ISV'
      const description = 'Test description'
      const contactEmail = 'test@example.com'

      api
        .post('/partner/connect')
        .matchHeader('accept', PARTNER_CONNECT_ACCEPT_HEADER)
        .matchHeader('content-type', /multipart\/form-data/)
        .reply(400, {
          errors: {
            slug: ['ISV with this slug already exists.'],
          },
          id: 'validation_error',
          message: 'Validation failed',
        })

      const {error} = await runCommand(Cmd, [
        slug,
        '--team',
        team,
        '--isv-name',
        isvName,
        '--description',
        description,
        '--contact-email',
        contactEmail,
      ])
      expect(error?.message).toContain("We can't create the partner integration")
      expect(error?.message).toContain('Validation failed')
      expect(error?.message).toContain('slug: ISV with this slug already exists.')
    })
  })
})

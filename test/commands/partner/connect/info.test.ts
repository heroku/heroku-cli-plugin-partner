import {runCommand} from '@heroku-cli/test-utils'
import nock from 'nock'
import {
  afterEach, beforeEach, describe, expect, it,
} from 'vitest'

import Cmd from '../../../../src/commands/partner/connect/info.js'
import {partnerConnectInfo, partnerConnectInfoWithoutOptionalFields} from '../../../helpers/fixtures.js'

const PARTNER_CONNECT_ACCEPT_HEADER = 'application/vnd.heroku+json; version=3.partner'

describe('partner:connect:info', () => {
  let api: nock.Scope
  const {env} = process

  beforeEach(() => {
    process.env = {}
    api = nock('https://api.heroku.com')
  })

  afterEach(() => {
    process.env = env
    nock.cleanAll()
  })

  describe('when requesting partner connect info', () => {
    it('requests partner connect info with correct accept header', async () => {
      const id = '3c0b2b51-8431-4ce8-8e5f-b4a76e509b36'

      api
        .get(`/partner/connect/${id}`)
        .matchHeader('accept', PARTNER_CONNECT_ACCEPT_HEADER)
        .reply(200, partnerConnectInfo)

      const {stderr, stdout} = await runCommand(Cmd, [id, '--json'])

      expect(stdout).toContain(`"id": "${id}"`)
      expect(stderr).toBe('')
    })

    it('displays formatted output without --json flag', async () => {
      const id = '3c0b2b51-8431-4ce8-8e5f-b4a76e509b36'

      api
        .get(`/partner/connect/${id}`)
        .matchHeader('accept', PARTNER_CONNECT_ACCEPT_HEADER)
        .reply(200, partnerConnectInfo)

      const {stderr, stdout} = await runCommand(Cmd, [id])

      expect(stdout).toContain('Slug')
      expect(stdout).toContain(partnerConnectInfo.slug)
      expect(stdout).toContain('Partner Integration')
      expect(stdout).toContain(partnerConnectInfo.name)
      expect(stdout).toContain('Status')
      expect(stdout).toContain(partnerConnectInfo.status)
      expect(stdout).toContain('Created At')
      expect(stdout).toContain(partnerConnectInfo.created_at)
      expect(stdout).toContain('Updated At')
      expect(stdout).toContain(partnerConnectInfo.updated_at)
      expect(stdout).toContain('Description')
      expect(stdout).toContain(partnerConnectInfo.description)
      expect(stdout).toContain('Documentation URL')
      expect(stdout).toContain(partnerConnectInfo.docs_url)
      expect(stdout).toContain('Logo URL')
      expect(stdout).toContain(partnerConnectInfo.logo_url)
      expect(stdout).toContain('Contact Email')
      expect(stdout).toContain(partnerConnectInfo.contact_email)
      expect(stdout).toContain('Team')
      expect(stdout).toContain(partnerConnectInfo.team.name)
      expect(stderr).toBe('')
    })

    it('shows a <Default: Heroku> for Logo URL when it\'s not set', async () => {
      const id = '3c0b2b51-8431-4ce8-8e5f-b4a76e509b36'

      api
        .get(`/partner/connect/${id}`)
        .matchHeader('accept', PARTNER_CONNECT_ACCEPT_HEADER)
        .reply(200, partnerConnectInfoWithoutOptionalFields)

      const {stderr, stdout} = await runCommand(Cmd, [id])
      expect(stdout).toMatch(/Logo URL:\s+<Default: Heroku>/)
      expect(stderr).toBe('')
    })

    it('shows a correct error message when partner integration isn\'t found', async () => {
      const id = '3c0b2b51-8431-4ce8-8e5f-b4a76e509b36'

      api
        .get(`/partner/connect/${id}`)
        .matchHeader('accept', PARTNER_CONNECT_ACCEPT_HEADER)
        .reply(404, {id: 'record_not_found', message: 'Record not found'})

      const {error} = await runCommand(Cmd, [id])
      expect(error?.message).toMatch(/Partner integration .* doesn't exist/)
    })

    it('shows a default error message when some other error occurs', async () => {
      const id = '3c0b2b51-8431-4ce8-8e5f-b4a76e509b36'

      api
        .get(`/partner/connect/${id}`)
        .matchHeader('accept', PARTNER_CONNECT_ACCEPT_HEADER)
        .reply(500, {id: 'some_other_error', message: 'Some other error'})

      const {error} = await runCommand(Cmd, [id])
      expect(error?.message).toMatch(/We can't retrieve partner integration .* details due to an unexpected error/)
    })
  })
})

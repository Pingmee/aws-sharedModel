import { describe, expect, it } from '@jest/globals'
import {
  historyChunkHasErrors,
  isHistoryMediaMessageQueueData,
  isHistoryMediaMessageQueueDataArray,
  isHistoryMessageQueueData,
  isHistoryMessageQueueDataArray,
  isHistoryStateSyncQueueData,
  isHistoryStateSyncQueueDataArray,
  isHistoryWhatsAppWebhookMessageEchoes,
  isWhatsAppWebhookAccountUpdate,
  isWhatsAppWebhookHistoryError,
  isWhatsAppWebhookHistoryMediaEcho,
  isWhatsAppWebhookHistoryMessage,
  isWhatsAppWebhookMediaMessage,
  normalizeWhatsAppWebhookHistoryError,
} from './WhatsAppHistory.js'

function echoWebhook(field: string, echoes: Record<string, unknown>[]) {
  return {
    object: 'whatsapp_business_account',
    entry: [ {
      id: 'waba',
      changes: [ {
        field,
        value: {
          messaging_product: 'whatsapp',
          metadata: { display_phone_number: '15550783881', phone_number_id: 'biz' },
          message_echoes: echoes,
        },
      } ],
    } ],
  }
}

const businessImageEcho = {
  from: '15550783881',
  to: '16505551234',
  to_user_id: 'US.123',
  id: 'wamid.echo1',
  timestamp: '1',
  type: 'image',
  image: { mime_type: 'image/jpeg', sha256: 'x', id: 'media-1' },
}

describe('history media echo vs live echo routing guards', () => {
  it('history message_echoes with media is a history media echo, not a live echo', () => {
    const payload = echoWebhook('history', [ businessImageEcho ])
    expect(isWhatsAppWebhookHistoryMediaEcho(payload)).toBe(true)
    expect(isHistoryWhatsAppWebhookMessageEchoes(payload)).toBe(false)
    expect(isWhatsAppWebhookMediaMessage(payload)).toBe(false)
    expect(isWhatsAppWebhookHistoryMessage(payload)).toBe(false)
    expect(isWhatsAppWebhookHistoryError(payload)).toBe(false)
  })

  it('accepts unknown history echo types that carry an asset id', () => {
    expect(isWhatsAppWebhookHistoryMediaEcho(echoWebhook('history', [ {
      ...businessImageEcho,
      type: 'unknown_media',
      image: undefined,
      unknown_media: { mime_type: 'x', sha256: 'y', id: 'media-2' },
    } ]))).toBe(true)
  })

  it('rejects empty or non-media history echoes', () => {
    expect(isWhatsAppWebhookHistoryMediaEcho(echoWebhook('history', []))).toBe(false)
    expect(isWhatsAppWebhookHistoryMediaEcho(echoWebhook('history', [ {
      from: '15550783881', to: '16505551234', id: 'w', timestamp: '1', type: 'text', text: { body: 'hi' },
    } ]))).toBe(false)
  })

  it('live smb_message_echoes still match the live echo guard only', () => {
    const payload = echoWebhook('smb_message_echoes', [ businessImageEcho ])
    expect(isHistoryWhatsAppWebhookMessageEchoes(payload)).toBe(true)
    expect(isWhatsAppWebhookHistoryMediaEcho(payload)).toBe(false)
  })
})

describe('history queue guards accept BSUID-only senders', () => {
  const historyItem = {
    associatedTo: 'ws',
    businessPhoneNumberId: 'biz',
    customerPhoneNumberId: 'US.123',
    customerMetaUserId: 'US.123',
    id: 'wamid.h1',
    timestamp: '1',
    type: 'text',
    text: { body: 'hi' },
    history_context: { status: 'read' },
  }

  it('accepts from or from_user_id, rejects neither', () => {
    expect(isHistoryMessageQueueData({ ...historyItem, from: '16505551234' })).toBe(true)
    expect(isHistoryMessageQueueData({ ...historyItem, from_user_id: 'US.123' })).toBe(true)
    expect(isHistoryMessageQueueData(historyItem)).toBe(false)
  })

  it('still requires the other history fields', () => {
    const { history_context: _ignored, ...noContext } = { ...historyItem, from_user_id: 'US.123' }
    expect(isHistoryMessageQueueData(noContext)).toBeFalsy()
  })

  it('media queue guard accepts from_user_id only', () => {
    expect(isHistoryMediaMessageQueueData({
      associatedTo: 'ws',
      businessPhoneNumberId: 'biz',
      from_user_id: 'US.123',
      id: 'wamid.m1',
      timestamp: '1',
      type: 'image',
      image: { mime_type: 'image/jpeg', sha256: 'x', id: 'm1' },
      whatsappConnection: {},
    })).toBe(true)
  })

  it('array guards detect the kind when item 0 is invalid', () => {
    const batch = [ { id: 'broken' }, { ...historyItem, from_user_id: 'US.123' } ]
    expect(isHistoryMessageQueueDataArray(batch)).toBe(true)
    expect(isHistoryMessageQueueDataArray([ { id: 'broken' } ])).toBe(false)
    expect(isHistoryMessageQueueDataArray([])).toBe(false)
  })

  it('media and state sync array guards do not claim history batches', () => {
    const batch = [ { ...historyItem, from_user_id: 'US.123', text: undefined } ]
    expect(isHistoryMediaMessageQueueDataArray(batch)).toBe(false)
    expect(isHistoryStateSyncQueueDataArray(batch)).toBe(false)
  })

  it('state sync item guard + array guard', () => {
    const add = { associatedTo: 'ws', businessPhoneNumberId: 'biz', customerMetaUserId: 'US.1', action: 'add' }
    expect(isHistoryStateSyncQueueData(add)).toBe(true)
    expect(isHistoryStateSyncQueueDataArray([ { nope: true }, add ])).toBe(true)
    expect(isHistoryStateSyncQueueDataArray([ { nope: true } ])).toBe(false)
  })
})

describe('isWhatsAppWebhookMediaMessage', () => {
  function mediaWebhook(type: string, payload: Record<string, unknown>) {
    return {
      object: 'whatsapp_business_account',
      entry: [ {
        id: 'waba',
        changes: [ {
          field: 'history',
          value: {
            messaging_product: 'whatsapp',
            metadata: { display_phone_number: '1', phone_number_id: '2' },
            messages: [ {
              from: '16505551234',
              id: 'wamid.1',
              timestamp: '1',
              type,
              [ type ]: payload,
            } ],
          },
        } ],
      } ],
    }
  }

  it('accepts sticker follow-ups', () => {
    expect(isWhatsAppWebhookMediaMessage(mediaWebhook('sticker', {
      mime_type: 'image/webp',
      sha256: 'abc',
      id: 'media-1',
    }))).toBe(true)
  })

  it('accepts generic media payloads with an asset id', () => {
    expect(isWhatsAppWebhookMediaMessage(mediaWebhook('unknown_media', {
      mime_type: 'application/octet-stream',
      sha256: 'abc',
      id: 'media-2',
    }))).toBe(true)
  })
})

describe('isHistoryMediaMessageQueueData', () => {
  it('accepts sticker queue rows', () => {
    expect(isHistoryMediaMessageQueueData({
      associatedTo: 'ws',
      businessPhoneNumberId: 'biz',
      from: '16505551234',
      id: 'wamid.1',
      timestamp: '1',
      type: 'sticker',
      sticker: { mime_type: 'image/webp', sha256: 'x', id: 'm1' },
      whatsappConnection: {},
    })).toBe(true)
  })
})

describe('history declined guards', () => {
  const declinedErrors = [ {
    code: 2593109,
    title: 'History sync is turned off',
    message: 'History sync is turned off',
    error_data: { details: 'History sharing is turned off by the business' },
  } ]

  it('matches Meta unwrapped declined payload', () => {
    const payload = {
      messaging_product: 'whatsapp',
      metadata: { display_phone_number: '1', phone_number_id: '2' },
      history: [ { errors: declinedErrors } ],
    }
    expect(isWhatsAppWebhookHistoryError(payload)).toBe(true)
    expect(historyChunkHasErrors(payload.history[ 0 ])).toBe(true)
  })

  it('matches wrapped declined payload and does not treat it as threads history', () => {
    const payload = {
      object: 'whatsapp_business_account',
      entry: [ {
        id: 'waba',
        changes: [ {
          field: 'history',
          value: {
            messaging_product: 'whatsapp',
            metadata: { display_phone_number: '1', phone_number_id: '2' },
            history: [ { errors: declinedErrors } ],
          },
        } ],
      } ],
    }
    expect(isWhatsAppWebhookHistoryError(payload)).toBe(true)
    expect(isWhatsAppWebhookHistoryMessage(payload)).toBe(false)
    expect(normalizeWhatsAppWebhookHistoryError(payload)?.metadata.phone_number_id).toBe('2')
  })
})

describe('isWhatsAppWebhookAccountUpdate', () => {
  it('accepts account_update without entry.time', () => {
    expect(isWhatsAppWebhookAccountUpdate({
      object: 'whatsapp_business_account',
      entry: [ {
        id: 'waba-1',
        changes: [ {
          field: 'account_update',
          value: { event: 'PARTNER_ADDED' },
        } ],
      } ],
    })).toBe(true)
  })

  it('accepts business_verification_status shaped updates', () => {
    expect(isWhatsAppWebhookAccountUpdate({
      object: 'whatsapp_business_account',
      entry: [ {
        id: 'waba-1',
        changes: [ {
          field: 'account_update',
          value: { business_verification_status: 'approved' },
        } ],
      } ],
    })).toBe(true)
  })
})

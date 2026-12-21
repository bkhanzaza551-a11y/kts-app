import chatReducer, { addMessage, fetchMessages, sendMessage } from '../src/store/chatSlice';

jest.mock('../src/api/chat', () => ({ chatApi: {} }));

describe('chat optimistic message persistence', () => {
  const roomSlug = 'general';
  const tempSticker = {
    id: 'temp-123',
    type: 'sticker',
    sticker: { id: 7, image_url: 'https://example.com/sticker.png' },
  };

  it('keeps a pending sticker when polling returns before the send request', () => {
    const withPending = chatReducer(undefined, addMessage({ roomSlug, message: tempSticker }));
    const polled = chatReducer(
      withPending,
      fetchMessages.fulfilled(
        { roomSlug, data: { success: true, data: [{ id: 1, type: 'text', message: 'Hello' }] } },
        'poll-request',
        { roomSlug, page: 1 },
      ),
    );

    expect(polled.messages[roomSlug]).toEqual([
      { id: 1, type: 'text', message: 'Hello' },
      tempSticker,
    ]);
  });

  it('replaces only the matching temporary sticker after the server saves it', () => {
    const withPending = chatReducer(undefined, addMessage({ roomSlug, message: tempSticker }));
    const savedSticker = { id: 22, type: 'sticker', sticker: { id: 7 } };
    const saved = chatReducer(
      withPending,
      sendMessage.fulfilled(
        { roomSlug, message: { success: true, data: savedSticker } },
        'send-request',
        { roomSlug, data: { type: 'sticker', sticker_id: 7 }, tempId: tempSticker.id },
      ),
    );

    expect(saved.messages[roomSlug]).toEqual([savedSticker]);
  });

  it('removes a failed temporary sticker instead of letting it vanish on a later poll', () => {
    const withPending = chatReducer(undefined, addMessage({ roomSlug, message: tempSticker }));
    const failed = chatReducer(
      withPending,
      sendMessage.rejected(
        new Error('Server error'),
        'send-request',
        { roomSlug, data: { type: 'sticker', sticker_id: 7 }, tempId: tempSticker.id },
      ),
    );

    expect(failed.messages[roomSlug]).toEqual([]);
  });
});

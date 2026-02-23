import React from 'react';
import { render, waitFor, act } from '@testing-library/react';
import ChatBox from '../ChatBox';
import axios from 'axios';

jest.mock('axios');

describe('ChatBox event dispatching', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    axios.get.mockReset();
    axios.post.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('dispatches newChatMessage and chatMessagesRead when new auditor message arrives and chat is open', async () => {
    const currentDocument = { id: 123, declarationNum: 'D123' };

    // 1) check-new API responds indicating a new message
    axios.get.mockImplementation((url) => {
      if (url.includes('check-new')) {
        return Promise.resolve({ data: { current_count: 1, new_message: true, total_count: 1 } });
      }

      // latest/?from_count=... returns the new messages
      if (url.includes('latest')) {
        return Promise.resolve({ data: { messages: [ { id: 1000, sender_or_receiver: 'receiver', sender: 'Auditor', timestamp: new Date().toISOString() } ], total_count: 1 } });
      }

      return Promise.resolve({ data: {} });
    });

    // Mock the mark-messages-read endpoint to succeed
    axios.post.mockImplementation((url) => {
      if (url.includes('mark-messages-read')) {
        return Promise.resolve({ data: { success: true, updated_count: 1 } });
      }
      return Promise.resolve({ data: {} });
    });

    const dispatchSpy = jest.spyOn(window, 'dispatchEvent');

    const { unmount } = render(
      <ChatBox
        open={true}
        onClose={() => {}}
        currentDocument={currentDocument}
        threadId={currentDocument.id}
        username={'Viewer'}
        source={'declaration'}
        org={null}
      />
    );

    // Advance timers to trigger the polling interval
    act(() => {
      jest.advanceTimersByTime(3500);
    });

    // wait for async effects (axios calls and event dispatches)
    await waitFor(() => {
      // newChatMessage should be dispatched
      const newChatCalls = dispatchSpy.mock.calls.filter(c => c[0] && c[0].type === 'newChatMessage');
      expect(newChatCalls.length).toBeGreaterThan(0);

      // chatMessagesRead should be dispatched (because chat is open and messages from others)
      const readCalls = dispatchSpy.mock.calls.filter(c => c[0] && c[0].type === 'chatMessagesRead');
      expect(readCalls.length).toBeGreaterThan(0);

      // mark-messages-read API should be called
      const postCalls = axios.post.mock.calls.filter(call => call[0] && call[0].includes('mark-messages-read'));
      expect(postCalls.length).toBeGreaterThan(0);
    });

    unmount();
  });
});

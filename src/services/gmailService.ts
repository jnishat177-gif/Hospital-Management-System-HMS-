export interface GmailMessageSummary {
  id: string;
  threadId: string;
  snippet?: string;
  subject: string;
  from: string;
  to?: string;
  date: string;
  unread: boolean;
  labels?: string[];
}

export interface SendEmailPayload {
  to: string;
  subject: string;
  body: string;
  isHtml?: boolean;
}

export interface GmailProfile {
  emailAddress: string;
  messagesTotal: number;
  threadsTotal: number;
  historyId: string;
}

const createBase64UrlEmail = (
  to: string,
  subject: string,
  body: string,
  isHtml: boolean = false
): string => {
  const str = [
    `To: ${to}`,
    `Subject: =?utf-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`,
    'MIME-Version: 1.0',
    isHtml ? 'Content-Type: text/html; charset=UTF-8' : 'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 7bit',
    '',
    body
  ].join('\r\n');

  return btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
};

export const getGmailProfile = async (accessToken: string): Promise<GmailProfile> => {
  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json'
    }
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to fetch Gmail profile (${response.status})`);
  }

  return await response.json();
};

export const listGmailMessages = async (
  accessToken: string,
  query?: string,
  maxResults: number = 20
): Promise<GmailMessageSummary[]> => {
  let url = `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`;
  if (query && query.trim().length > 0) {
    url += `&q=${encodeURIComponent(query)}`;
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json'
    }
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to list Gmail messages (${response.status})`);
  }

  const data = await response.json();
  const rawList: { id: string; threadId: string }[] = data.messages || [];

  if (rawList.length === 0) return [];

  // Fetch metadata headers for each message (parallelized for top results)
  const summaries = await Promise.all(
    rawList.slice(0, maxResults).map(async (item) => {
      try {
        const detailRes = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${item.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              Accept: 'application/json'
            }
          }
        );
        if (!detailRes.ok) {
          return {
            id: item.id,
            threadId: item.threadId,
            subject: '(No Subject)',
            from: 'Unknown',
            date: '',
            unread: false
          };
        }

        const msgData = await detailRes.json();
        const headers = msgData.payload?.headers || [];
        const subjectHeader = headers.find((h: any) => h.name.toLowerCase() === 'subject')?.value || '(No Subject)';
        const fromHeader = headers.find((h: any) => h.name.toLowerCase() === 'from')?.value || 'Unknown Sender';
        const toHeader = headers.find((h: any) => h.name.toLowerCase() === 'to')?.value || '';
        const dateHeader = headers.find((h: any) => h.name.toLowerCase() === 'date')?.value || '';
        const labels: string[] = msgData.labelIds || [];

        return {
          id: item.id,
          threadId: item.threadId,
          snippet: msgData.snippet || '',
          subject: subjectHeader,
          from: fromHeader,
          to: toHeader,
          date: dateHeader ? new Date(dateHeader).toLocaleDateString() : '',
          unread: labels.includes('UNREAD'),
          labels
        };
      } catch {
        return {
          id: item.id,
          threadId: item.threadId,
          subject: 'Message',
          from: 'Sender',
          date: '',
          unread: false
        };
      }
    })
  );

  return summaries;
};

export const sendGmailMessage = async (
  accessToken: string,
  payload: SendEmailPayload
): Promise<{ id: string; threadId: string }> => {
  const raw = createBase64UrlEmail(
    payload.to,
    payload.subject,
    payload.body,
    payload.isHtml
  );

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to send email via Gmail API (${response.status})`);
  }

  return await response.json();
};

export const deleteGmailMessage = async (
  accessToken: string,
  messageId: string
): Promise<void> => {
  const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (!response.ok && response.status !== 204) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to delete message (${response.status})`);
  }
};

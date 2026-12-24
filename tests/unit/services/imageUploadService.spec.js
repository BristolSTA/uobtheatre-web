import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as Sentry from '@sentry/browser';
import imageUpload from '@/services/imageUploadService';

vi.mock('@sentry/browser', () => ({ captureException: vi.fn() }));
vi.mock('@/store/auth', () => ({
  default: () => ({ getToken: () => Promise.resolve('my-token') })
}));

describe('Image Upload Service', () => {
  const file = new File(['image'], 'original.png', { type: 'image/png' });
  let fetchMock;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('$fetch', fetchMock);
    vi.stubGlobal('useRuntimeConfig', () => ({
      public: { api: { uploadEndpoint: 'https://api.example.com/upload/' } }
    }));
  });

  it('uploads the file and returns the response', async () => {
    fetchMock.mockResolvedValue({ global_id: 'image_123' });

    expect(await imageUpload(file, 'cover.png')).toEqual({
      global_id: 'image_123'
    });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.example.com/upload/');
    expect(options.method).toBe('POST');
    // Setting a Content-Type here would drop the form boundary and break the upload
    expect(options.headers).toEqual({ Authorization: 'JWT my-token' });
    expect(options.body.get('file').name).toBe('cover.png');
  });

  it('returns null and reports the failure without the token', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = Object.assign(new Error('Too large'), {
      name: 'FetchError',
      request: 'https://api.example.com/upload/',
      options: { headers: { Authorization: 'JWT my-token' } },
      status: 413,
      data: { detail: 'Too large' }
    });
    fetchMock.mockRejectedValue(error);

    expect(await imageUpload(file, 'cover.png')).toBeNull();

    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      extra: {
        request: 'https://api.example.com/upload/',
        status: 413,
        data: { detail: 'Too large' }
      }
    });
  });
});

import { trackBusinessEvent } from '@/services/analyticsTracking';
import { bumpHistory } from '@/services/analyticsHistoryService';
import { updateDoc, doc } from 'firebase/firestore';

jest.mock('@/config/firebase', () => ({ db: {} }));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(() => ({ __doc: true })),
  updateDoc: jest.fn(),
  increment: jest.fn((n) => ({ __inc: n })),
  serverTimestamp: jest.fn(() => ({ __ts: true })),
}));

jest.mock('@/services/analyticsHistoryService', () => ({
  bumpHistory: jest.fn(),
}));

describe('analyticsTracking + history', () => {
  beforeEach(() => jest.clearAllMocks());

  it('calls bumpHistory for view', async () => {
    await trackBusinessEvent({ businessId: 'b1', type: 'view' });
    expect(bumpHistory).toHaveBeenCalledWith({ businessId: 'b1', views: 1 });
    expect(updateDoc).toHaveBeenCalled();
  });

  it('calls bumpHistory for click', async () => {
    await trackBusinessEvent({ businessId: 'b1', type: 'click' });
    expect(bumpHistory).toHaveBeenCalledWith({ businessId: 'b1', clicks: 1 });
  });
});

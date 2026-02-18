import { trackBusinessEvent } from '@/services/analyticsTracking';
import { updateDoc, increment, serverTimestamp, doc } from 'firebase/firestore';

jest.mock('@/config/firebase', () => ({
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  updateDoc: jest.fn(),
  increment: jest.fn((n) => ({ __inc: n })),
  serverTimestamp: jest.fn(() => ({ __ts: true })),
}));

describe('analyticsTracking', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (doc as jest.Mock).mockReturnValue({ __doc: true });
  });

  it('increments views on view', async () => {
    await trackBusinessEvent({ businessId: 'b1', type: 'view', source: 'home' });

    expect(updateDoc).toHaveBeenCalledWith(
      { __doc: true },
      expect.objectContaining({
        'analytics.views': { __inc: 1 },
        'analytics.lastUpdated': { __ts: true },
      })
    );
  });

  it('increments clickThroughs on click', async () => {
    await trackBusinessEvent({ businessId: 'b1', type: 'click' });

    expect(updateDoc).toHaveBeenCalledWith(
      { __doc: true },
      expect.objectContaining({
        'analytics.clickThroughs': { __inc: 1 },
      })
    );
  });

  it('increments saves on favourite', async () => {
    await trackBusinessEvent({ businessId: 'b1', type: 'favourite' });

    expect(updateDoc).toHaveBeenCalledWith(
      { __doc: true },
      expect.objectContaining({
        'analytics.saves': { __inc: 1 },
      })
    );
  });

  it('decrements saves on unfavourite', async () => {
    await trackBusinessEvent({ businessId: 'b1', type: 'unfavourite' });

    expect(updateDoc).toHaveBeenCalledWith(
      { __doc: true },
      expect.objectContaining({
        'analytics.saves': { __inc: -1 },
      })
    );
  });
});

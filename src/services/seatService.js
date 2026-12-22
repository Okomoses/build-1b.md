export function createSeatService(repo, waitlistService) {
  return {
    async releaseAndOffer(tierId, quantity) {
      await repo.releaseSeats(tierId, quantity);
      if (waitlistService) await waitlistService.offerNext(tierId);
    },
  };
}

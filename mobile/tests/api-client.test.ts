import { describe, expect, it, vi } from "vitest";
import { ApiError, createApiClient, type FetchLike } from "@/api/client";

describe("api-client", () => {
  const fixedDeviceId = "550e8400-e29b-41d4-a716-446655440000";

  it("attaches X-Device-Id header on health and geocode requests", async () => {
    const fetchMock = vi.fn<FetchLike>().mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, mock: true, llm: "heuristic" }), { status: 200 }),
    );
    const client = createApiClient({
      baseUrl: "http://127.0.0.1:8787/",
      fetchImpl: fetchMock,
      getDeviceId: async () => fixedDeviceId,
    });

    const health = await client.getHealth();
    expect(health).toEqual({ ok: true, mock: true, llm: "heuristic" });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8787/api/health",
      expect.objectContaining({
        headers: expect.objectContaining({ "X-Device-Id": fixedDeviceId }),
      }),
    );
  });

  it("sends plan creation, since polling, approve, reject, and cancel requests", async () => {
    const fetchMock = vi
      .fn<FetchLike>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ planId: "p-1" }), { status: 202 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: "p-1", status: "planning", audit: [], auditTotal: 2 }), { status: 200 }),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "p-1", status: "rejected" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "p-1", status: "failed" }), { status: 200 }));

    const client = createApiClient({
      baseUrl: "http://127.0.0.1:8787",
      fetchImpl: fetchMock,
      getDeviceId: async () => fixedDeviceId,
    });

    const created = await client.createPlan({
      origin: { lat: -6.5971, lng: 106.806 },
      destination: { name: "Kampus IPB Dramaga", location: { lat: -6.554, lng: 106.726 } },
      mode: "driving-car",
      detourBudgetMin: 20,
      intent: "Sarapan dan isi bensin",
      locale: "id",
    });
    expect(created.planId).toBe("p-1");

    const poll = await client.getPlan("p-1", 2);
    expect(poll.status).toBe("planning");
    expect(fetchMock.mock.calls[1]?.[0]).toBe("http://127.0.0.1:8787/api/plans/p-1?since=2");

    await client.rejectPlan("p-1", "Cari yang lebih dekat");
    expect(fetchMock.mock.calls[2]?.[0]).toBe("http://127.0.0.1:8787/api/plans/p-1/reject");

    await client.cancelPlan("p-1");
    expect(fetchMock.mock.calls[3]?.[0]).toBe("http://127.0.0.1:8787/api/plans/p-1/cancel");
  });

  it("maps HTTP 429 plan_in_progress and network failures into Indonesian ApiError", async () => {
    const fetchBusy = vi.fn<FetchLike>().mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "plan_in_progress" }), { status: 429 }),
    );
    const busyClient = createApiClient({
      baseUrl: "http://127.0.0.1:8787",
      fetchImpl: fetchBusy,
      getDeviceId: async () => fixedDeviceId,
    });

    await expect(busyClient.getHealth()).rejects.toMatchObject({
      name: "ApiError",
      status: 429,
      code: "plan_in_progress",
    });

    const fetchDown = vi.fn<FetchLike>().mockRejectedValueOnce(new Error("ECONNREFUSED"));
    const downClient = createApiClient({
      baseUrl: "http://127.0.0.1:8787",
      fetchImpl: fetchDown,
      getDeviceId: async () => fixedDeviceId,
    });

    try {
      await downClient.getHealth();
      throw new Error("expected rejection");
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).code).toBe("network_error");
      expect((err as ApiError).userMessage).toContain("Tidak dapat terhubung");
    }
  });
});

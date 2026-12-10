import { defineFlow } from "@docframes/flow/validate"

/** Sample flow over request-path. Arc: problem → mechanics → result → recap. */
export const requestFlow = defineFlow({
  schemaVersion: 1,
  id: "request-flow",
  title: { vi: "Theo chân một request", en: "Follow one request" },
  diagram: "request-path",
  code: {
    lang: "ts",
    title: "orders.ts",
    source: `export async function getOrders(userId: string) {
  const cached = await cache.get(\`orders:\${userId}\`)
  if (cached) return cached
  const rows = await db.query("select * from orders where user_id = $1", [userId])
  await cache.set(\`orders:\${userId}\`, rows, { ttl: 60 })
  return rows
}`,
  },
  steps: [
    {
      kind: "problem",
      label: { vi: "Người dùng mở trang đơn hàng", en: "A user opens the orders page" },
      body: {
        vi: "Trình duyệt gửi `GET /orders`. Ta muốn trả lời nhanh mà không làm database quá tải.",
        en: "The browser sends `GET /orders`. We want a fast answer without overloading the database.",
      },
      state: { lit: ["browser", "app"], packets: ["browser->app"], dim: "rest" },
      lines: [1],
      claim: "illustration",
    },
    {
      kind: "mechanics",
      label: { vi: "Hỏi cache trước", en: "Ask the cache first" },
      body: {
        vi: "App server tìm key `orders:<userId>` trong cache. Có thì trả ngay, **không chạm database**.",
        en: "The app server looks up `orders:<userId>` in the cache. On a hit it returns at once, **never touching the database**.",
      },
      analogy: {
        icon: "utensils",
        text: {
          vi: "Món hay gọi được nấu sẵn ở quầy. Khách gọi là bưng ra, không cần vào bếp.",
          en: "Popular dishes wait ready at the counter. When a guest orders one, it goes straight out without a trip to the kitchen.",
        },
      },
      state: { lit: ["app", "cache"], packets: ["app->cache"], dim: "rest" },
      lines: [2, 3],
    },
    {
      kind: "mechanics",
      label: { vi: "Cache trống: hỏi database", en: "Cache miss: ask the database" },
      body: {
        vi: "Không có trong cache thì truy vấn database, rồi lưu kết quả vào cache **60 giây** cho lần sau.",
        en: "On a miss, query the database, then keep the result in the cache for **60 seconds** for next time.",
      },
      state: { lit: ["app", "db", "cache"], packets: ["app->db"], dim: "rest", say: [{ target: "db", text: { vi: "chậm hơn", en: "slower" } }] },
      lines: [4, 5],
      facts: [{ label: "TTL", value: "60 s" }],
      claim: "illustration",
    },
    {
      kind: "recap",
      label: { vi: "Tóm tắt", en: "Recap" },
      body: {
        vi: "Cache trả lời phần lớn request. Database chỉ làm việc khi cache trống hoặc hết hạn.",
        en: "The cache answers most requests. The database only works on a miss or after expiry.",
      },
      state: { found: ["cache"] },
      lines: [6],
    },
  ],
})

import { getCloudflareContext } from "@opennextjs/cloudflare";

export async function callWorkerStore(operation, args) {
  const { env } = await getCloudflareContext({ async: true });
  return env.SHOP_STORE.getByName("furniture").run(operation, args);
}

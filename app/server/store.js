export { orderIdPattern } from "./store-schema";

export async function shopCall(operation, ...args) {
  if (process.env.FURNITURE_WORKERS_BUILD === "1") {
    return (await import("./store-worker")).callWorkerStore(operation, args);
  }
  return (await import("./store-local")).callLocalStore(operation, args);
}

export const readCatalog = () => shopCall("readCatalog");
export const readProduct = (id) => shopCall("readProduct", id);
export const writeProduct = (product, revision, photo) => shopCall("writeProduct", product, revision, photo);
export const listOrders = () => shopCall("listOrders");
export const listCustomerOrders = (id) => shopCall("listCustomerOrders", id);
export const readCustomerOrder = (customer, id) => shopCall("readCustomerOrder", customer, id);
export const changeOrderStatus = (id, status) => shopCall("changeOrderStatus", id, status);

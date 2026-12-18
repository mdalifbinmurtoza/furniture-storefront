import { shopCall } from "./store";

export const readCustomerProfile = (id) => shopCall("readCustomerProfile", id);
export const listCustomers = () => shopCall("listCustomers");
export const readCustomerAvatar = (id) => shopCall("readCustomerAvatar", id);
export const updateCustomerProfile = (id, profile) => shopCall("updateCustomerProfile", id, profile);
export const updateCustomerAddress = (id, address) => shopCall("updateCustomerAddress", id, address);
export const replaceCustomerPassword = (id, oldPassword, newPassword) => shopCall("replaceCustomerPassword", id, oldPassword, newPassword);

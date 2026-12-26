import { request } from "./client";
import { MessageResponse } from "./contracts";

export interface ContactInput {
    name: string;
    email: string;
    message: string;
}

export const submitContact = (data: ContactInput) =>
    request<MessageResponse>("POST", "/contact", { body: { ...data } });

import { RefObject } from "react";
import { ProfileSchema } from "../schemas/profile";
import type { SectionSubmitOptions } from "./dashboard";

type SessionData = {
    user?: {
        id?: string | null;
    } | null;
} | null;

export type Props = {
    profile?: ProfileSchema;
    session?: SessionData;
    formRef: RefObject<HTMLFormElement | null>;
    onSubmit: (data: ProfileSchema, options?: SectionSubmitOptions) => void | Promise<void>;
};
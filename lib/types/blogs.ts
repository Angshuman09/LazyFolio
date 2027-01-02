import { RefObject } from "react";
import { BlogsSchema } from "../schemas/blogs";
import type { Control, UseFormRegister, UseFormSetValue } from "react-hook-form";
import type { SectionSubmitOptions } from "./dashboard";

export type ProfileBlog = {
    id?: string | null;
    type?: "INTERNAL" | "EXTERNAL" | null;
    title?: string | null;
    description?: string | null;
    blogLink?: string | null;
    content?: string | null;
    isPublished?: boolean | null;
    isEnabled?: boolean | null;
    isenable?: boolean | null;
    slug?: string | null;
  };
  
export type Props = {
    profile?: BlogsProfile;
    formRef: RefObject<HTMLFormElement | null>;
    onSubmit?: (data: BlogsSchema, options?: SectionSubmitOptions) => void | Promise<void>;
    mode?: "EXTERNAL" | "INTERNAL";
    maxItems?: number;
    limitMessage?: string;
    isSubscribed?: boolean;
    onSupportMe?: () => void;
  };

export type BlogsProfile = {
    id?: string;
    blogs?: ProfileBlog[];
  };


export type TiptapEditorProps = {
    index: number;
    control: Control<BlogsSchema>;
    register: UseFormRegister<BlogsSchema>;
    setValue: UseFormSetValue<BlogsSchema>;
    onClose: () => void;
    isSubscribed?: boolean;
    onSupportMe?: () => void;
  };

import { prisma } from "@/lib/prisma";
import { NextResponse, NextRequest } from "next/server";
import { deleteFromCloudinary } from "@/lib/utils/cloudinary";
import { ensureHttpsCloudinaryUrl } from "@/lib/utils/cloudinary-url";
import { verifySession } from "@/lib/auth/auth-api";
import { revalidateProfile } from "@/lib/cache/revalidate";
import { handleApiError } from "@/lib/errors/api";

export async function POST(request: NextRequest) {
    const { errorResponse, session } = await verifySession();
    if (errorResponse) return errorResponse;

    try {
        const { avatar, avatarPublicId, banner, bannerPublicId } = (await request.json()) as { 
            avatar?: string | null, 
            avatarPublicId?: string | null,
            banner?: string | null, 
            bannerPublicId?: string | null,
        };

        const userId = session!.user.id;

        if (avatar === undefined && banner === undefined) {
            return NextResponse.json({ error: 'No images provided' }, { status: 400 });
        }

        const currentprofile = await prisma.profile.findUnique({
            where: { userId: userId },
            select:
            {
                avatar: true,
                avatarPublicId: true,
                banner: true,
                bannerPublicId: true
            }
        });
        if (!currentprofile) {
            return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
        }

        const normalizedAvatar =
            avatar === undefined ? undefined : ensureHttpsCloudinaryUrl(avatar);
        const normalizedBanner =
            banner === undefined ? undefined : ensureHttpsCloudinaryUrl(banner);

        if (
            normalizedAvatar !== undefined &&
            currentprofile.avatar &&
            ensureHttpsCloudinaryUrl(currentprofile.avatar) !== normalizedAvatar
        ) {
            if (currentprofile.avatarPublicId) {
                await deleteFromCloudinary(currentprofile.avatarPublicId);
            }
        }

        if (
            normalizedBanner !== undefined &&
            currentprofile.banner &&
            ensureHttpsCloudinaryUrl(currentprofile.banner) !== normalizedBanner
        ) {
            if (currentprofile.bannerPublicId) {
                await deleteFromCloudinary(currentprofile.bannerPublicId);
            }
        }

        const updatedProfile = await prisma.profile.update({
            where: { userId: userId },
            data: {
                avatar: normalizedAvatar,
                avatarPublicId,
                banner: normalizedBanner,
                bannerPublicId
            },
            select: {
                avatar: true,
                avatarPublicId: true,
                banner: true,
                bannerPublicId: true,
                username: true
            }
        });

        if (updatedProfile.username) {
            revalidateProfile(updatedProfile.username);
        }

        return NextResponse.json({ currentprofile: updatedProfile }, { status: 200 });
    }
    catch (error) {
        return handleApiError(error, "images/save");
    }
}

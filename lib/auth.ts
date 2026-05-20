import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "@/lib/prisma";

const googleScopes = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/calendar.events"
].join(" ");

const googleProvider =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? [
        GoogleProvider({
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          authorization: {
            params: {
              scope: googleScopes,
              access_type: "offline",
              prompt: "consent"
            }
          }
        })
      ]
    : [];

export const authOptions: NextAuthOptions = {
  providers: googleProvider,
  session: {
    strategy: "jwt"
  },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile?.email) {
        token.email = profile.email;
        token.name = profile.name;
        token.picture = profile.image;

        await prisma.user.upsert({
          where: { email: profile.email },
          update: {
            name: profile.name,
            image: profile.image,
            googleAccessToken: account.access_token,
            googleRefreshToken: account.refresh_token ?? undefined
          },
          create: {
            email: profile.email,
            name: profile.name,
            image: profile.image,
            googleAccessToken: account.access_token,
            googleRefreshToken: account.refresh_token
          }
        });
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.email = token.email;
        session.user.name = token.name;
        session.user.image = token.picture as string | null | undefined;
      }

      return session;
    }
  }
};

export function isGoogleAuthConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

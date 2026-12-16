import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import User from '../models/User.js';
import { env } from './environment.js';

export function configurePassport() {
  if (env.googleClientId && env.googleClientSecret) {
    passport.use(new GoogleStrategy({
      clientID: env.googleClientId,
      clientSecret: env.googleClientSecret,
      callbackURL: `${env.apiUrl.replace(/\/$/, '')}/api/auth/google/callback`,
    }, async (_accessToken, _refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value?.trim().toLowerCase();
        if (!email || email !== env.adminEmail) return done(null, false, { message: 'Unauthorized admin account' });
        let user = await User.findOne({ email });
        if (user && !user.isActive) return done(null, false, { message: 'Account disabled' });
        if (user) {
          user.googleId = profile.id;
          user.name = profile.displayName || user.name;
          user.photo = profile.photos?.[0]?.value || user.photo;
          user.lastLogin = new Date();
          user.role = 'SUPER_ADMIN';
          await user.save();
        } else {
          user = await User.create({
            email,
            googleId: profile.id,
            name: profile.displayName || email,
            photo: profile.photos?.[0]?.value,
            role: 'SUPER_ADMIN',
            isActive: true,
            lastLogin: new Date()
          });
        }
        return done(null, user);
      } catch (error) { return done(error); }
    }));
  }

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id, done) => {
    try { done(null, await User.findById(id)); } catch (error) { done(error); }
  });
}

export default passport;

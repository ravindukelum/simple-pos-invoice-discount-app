import { supabase } from '../supabase';
import type { Session, User } from '@supabase/supabase-js';

export class SessionManager {
  private static readonly SESSION_KEY = 'pos_session';
  private static readonly TOKEN_REFRESH_THRESHOLD = 5 * 60 * 1000; // 5 minutes in milliseconds

  /**
   * Check if the current session is valid and refresh if needed
   */
  static async validateAndRefreshSession(): Promise<boolean> {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error('Error getting session:', error);
        return false;
      }

      if (!session) {
        console.log('No active session found');
        return false;
      }

      // Check if token is about to expire
      const expiresAt = session.expires_at ? session.expires_at * 1000 : 0;
      const now = Date.now();
      const timeUntilExpiry = expiresAt - now;

      if (timeUntilExpiry < this.TOKEN_REFRESH_THRESHOLD) {
        console.log('Token is about to expire, refreshing...');
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        
        if (refreshError) {
          console.error('Error refreshing session:', refreshError);
          return false;
        }

        if (refreshData.session) {
          console.log('Session refreshed successfully');
          this.saveSessionToStorage(refreshData.session);
          return true;
        }
      }

      // Session is valid
      this.saveSessionToStorage(session);
      return true;
    } catch (error) {
      console.error('Error validating session:', error);
      return false;
    }
  }

  /**
   * Save session data to localStorage for persistence
   */
  private static saveSessionToStorage(session: Session): void {
    try {
      const sessionData = {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: session.expires_at,
        user: session.user
      };
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(sessionData));
    } catch (error) {
      console.error('Error saving session to storage:', error);
    }
  }

  /**
   * Get session data from localStorage
   */
  static getSessionFromStorage(): { access_token: string; refresh_token: string; expires_at: number; user: User } | null {
    try {
      const sessionData = localStorage.getItem(this.SESSION_KEY);
      return sessionData ? JSON.parse(sessionData) : null;
    } catch (error) {
      console.error('Error getting session from storage:', error);
      return null;
    }
  }

  /**
   * Clear session data from localStorage
   */
  static clearSessionFromStorage(): void {
    try {
      localStorage.removeItem(this.SESSION_KEY);
    } catch (error) {
      console.error('Error clearing session from storage:', error);
    }
  }

  /**
   * Check if user has a valid session without making API calls
   */
  static hasValidStoredSession(): boolean {
    const sessionData = this.getSessionFromStorage();
    if (!sessionData || !sessionData.expires_at) {
      return false;
    }

    const expiresAt = sessionData.expires_at * 1000;
    const now = Date.now();
    return expiresAt > now;
  }

  /**
   * Initialize session on app startup
   */
  static async initializeSession(): Promise<{ user: User | null; isValid: boolean }> {
    try {
      // First check if we have a valid stored session
      if (this.hasValidStoredSession()) {
        const sessionData = this.getSessionFromStorage();
        return { user: sessionData?.user || null, isValid: true };
      }

      // If no valid stored session, check with Supabase
      const isValid = await this.validateAndRefreshSession();
      if (isValid) {
        const { data: { session } } = await supabase.auth.getSession();
        return { user: session?.user || null, isValid: true };
      }

      return { user: null, isValid: false };
    } catch (error) {
      console.error('Error initializing session:', error);
      return { user: null, isValid: false };
    }
  }

  /**
   * Handle logout and cleanup
   */
  static async logout(): Promise<void> {
    try {
      await supabase.auth.signOut();
      this.clearSessionFromStorage();
      // Clear all app data
      localStorage.clear();
    } catch (error) {
      console.error('Error during logout:', error);
      // Clear local data even if logout fails
      this.clearSessionFromStorage();
      localStorage.clear();
    }
  }
}
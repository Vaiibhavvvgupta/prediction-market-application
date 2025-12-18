import { OAuth2Client } from 'google-auth-library';
import { logger } from '../../../utils/logger';

export class GoogleAuthService {
  private client: OAuth2Client;

  constructor() {
    this.client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  }

  public async verifyIdToken(idToken: string): Promise<{ email: string; name: string; picture: string }> {
    try {
      console.log(this.client)
      const ticket = await this.client.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID
      });

      const payload = ticket.getPayload();
      
      if (!payload || !payload.email) {
        throw new Error('Invalid Google token');
      }

      return {
        email: payload.email,
        name: payload.name || '',
        picture: payload.picture || ''
      };
      
    } catch (error) {
      logger.error('Google token verification error:', error);
      throw new Error('Invalid Google token');
    }
  }
}

export default new GoogleAuthService();
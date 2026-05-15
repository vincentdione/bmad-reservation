import type { Metadata } from 'next';
import './globals.css';
import { QueryProvider, AuthProvider, ToastProvider, SocketProvider } from '@/providers';
import { ThemeProvider } from '@/providers/theme-provider';

export const metadata: Metadata = {
  title: 'Reservation App — Location de luxe',
  description: 'Plateforme de location touristique haut de gamme au Sénégal',
};

// Token sync script: runs before React hydration to ensure cookie is set when tokens exist
// This handles the case where localStorage persists but the session cookie expired
const TOKEN_SYNC = `(function(){try{
  var stored=localStorage.getItem('auth-storage');
  if(stored){
    try{
      var parsed=JSON.parse(stored);
      var token=parsed&&parsed.state&&parsed.state.accessToken;
      if(token){
        var hasCookie=document.cookie.split('; ').some(function(c){return c.indexOf('access_token=')===0});
        if(!hasCookie){
          document.cookie='access_token='+encodeURIComponent(token)+';path=/;max-age='+(60*60*24*7)+';SameSite=Lax';
        }
      }
    }catch(e){}
  }
}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <script dangerouslySetInnerHTML={{ __html: TOKEN_SYNC }} />
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider>
          <QueryProvider>
            <AuthProvider>
              <ToastProvider>
                <SocketProvider>
                  {children}
                </SocketProvider>
              </ToastProvider>
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

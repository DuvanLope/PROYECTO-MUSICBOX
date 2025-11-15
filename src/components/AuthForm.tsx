import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Separator } from "./ui/separator";
import { MusicBoxLogo } from "./MusicBoxLogo";
import { GoogleSetupWarning } from "./GoogleSetupWarning";
import { Mail, Lock, ArrowLeft } from "lucide-react";
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from "../utils/supabase/client";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import logger from '../utils/logger';

// Componente SVG personalizado para el icono de Google
const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

interface AuthFormProps {
  onAuthSuccess: (user: { email: string; name: string }) => void;
}

type AuthView = 'main' | 'forgot-password' | 'signup';

export function AuthForm({ onAuthSuccess }: AuthFormProps) {
  const [currentView, setCurrentView] = useState<AuthView>('main');
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: ''
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.email) {
      newErrors.email = 'El correo electrónico es requerido';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Por favor ingresa un correo electrónico válido';
    }

    if (currentView !== 'forgot-password') {
      if (!formData.password) {
        newErrors.password = 'La contraseña es requerida';
      } else if (formData.password.length < 6) {
        newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
      }
    }

    if (currentView === 'signup') {
      if (!formData.name) {
        newErrors.name = 'El nombre es requerido';
      } else if (formData.name.length < 2) {
        newErrors.name = 'El nombre debe tener al menos 2 caracteres';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    
    try {
      // Validate supabase config
      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        console.error('Supabase configuration missing. Please set SUPABASE_URL and PUBLIC_ANON_KEY.');
        setErrors({ email: 'Configuración de Supabase incompleta. Contacta al administrador.' });
        setIsLoading(false);
        return;
      }

      // Debug: log masked config
      try {
    // eslint-disable-next-line no-console
    logger.info('Supabase config for OAuth:', { url: SUPABASE_URL, anonKeySet: !!SUPABASE_ANON_KEY });
      } catch (e) {}

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });

  // Debug: log response
  logger.debug('signInWithOAuth response', { data, error });

      if (error) {
        logger.warn('Google login error:', error);
        setErrors({ email: 'Error al iniciar sesión con Google. Por favor intenta de nuevo.' });
      } else if (data?.url) {
        // For certain environments supabase returns a url to redirect to
        window.location.href = data.url;
      } else {
        // No url returned - log and inform user to check console/network
  logger.warn('No redirect URL returned from signInWithOAuth; check Supabase provider settings and network requests.');
        setErrors({ email: 'No se pudo iniciar el flujo de Google. Revisa la consola y la configuración de Supabase.' });
      }
      // Auth state listener will still handle success flow
  } catch (error) {
  logger.warn('Google login error:', error);
      setErrors({ email: 'Error al conectar con Google. Por favor intenta de nuevo.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsLoading(true);

    try {
      // Add timeout to login request
      const loginPromise = supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });
      
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Login timeout')), 15000)
      );

      const { data, error } = await Promise.race([loginPromise, timeoutPromise]) as any;

      if (error) {
        logger.warn('Email login error:', error);
        if (error.message && typeof error.message === 'string' && error.message.includes('Invalid login credentials')) {
          setErrors({ email: 'Credenciales incorrectas. Verifica tu email y contraseña.' });
        } else {
          setErrors({ email: 'Error al iniciar sesión. Por favor intenta de nuevo.' });
        }
      } else if (data.user) {
        // onAuthSuccess will be called by the auth state listener
        logger.info('Login successful for:', data.user.email);
      }
    } catch (err) {
      logger.warn('Email login error:', err);
      if (err instanceof Error && err.message === 'Login timeout') {
        setErrors({ email: 'La conexión está tardando mucho. Por favor intenta de nuevo.' });
      } else {
        setErrors({ email: 'Error de conexión. Por favor intenta de nuevo.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.email) {
      setErrors({ email: 'El correo electrónico es requerido' });
      return;
    }

    if (!validateEmail(formData.email)) {
      setErrors({ email: 'Por favor ingresa un correo electrónico válido' });
      return;
    }

    setIsLoading(true);
    
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(formData.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        logger.warn('Password reset error:', error);
        setErrors({ email: 'Error al enviar el correo de recuperación. Intenta de nuevo.' });
      } else {
        // Success - show confirmation
        setCurrentView('main');
        setFormData({ email: '', password: '', name: '' });
        setErrors({});
        // You could show a success message here
      }
    } catch (error) {
      logger.warn('Password reset error:', error);
      setErrors({ email: 'Error de conexión. Por favor intenta de nuevo.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsLoading(true);

    try {
      // Add timeout to signup request
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-92e16306/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          name: formData.name
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const result = await response.json();

      if (!response.ok) {
        logger.warn('Signup error:', result.error);
        if (result.error.includes('User already registered')) {
          setErrors({ email: 'Este correo ya está registrado. ¿Quieres iniciar sesión?' });
        } else {
          setErrors({ email: 'Error al crear la cuenta. Por favor intenta de nuevo.' });
        }
      } else {
        logger.info('Signup successful:', result);
        // Now sign in the user with timeout
        const loginPromise = supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });
        
        const loginTimeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Auto-signin timeout')), 10000)
        );

        const { data, error } = await Promise.race([loginPromise, loginTimeoutPromise]) as any;

        if (error) {
          logger.warn('Auto-signin error after signup:', error);
          setErrors({ email: 'Cuenta creada exitosamente. Por favor inicia sesión.' });
          setCurrentView('main');
        }
        // onAuthSuccess will be called by the auth state listener
      }
    } catch (err) {
      logger.warn('Signup error:', err);
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrors({ email: 'La conexión está tardando mucho. Por favor intenta de nuevo.' });
      } else {
        setErrors({ email: 'Error de conexión. Por favor intenta de nuevo.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (currentView === 'signup') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-card border-border">
          <CardHeader className="text-center space-y-4">
            <div className="flex justify-center">
              <MusicBoxLogo size="xl" />
            </div>
            <div className="space-y-2">
              <CardTitle>Crear cuenta</CardTitle>
              <CardDescription>
                Crea tu cuenta para comenzar a descubrir música personalizada
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre completo</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Tu nombre completo"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="bg-input-background border-border"
                  disabled={isLoading}
                />
                {errors.name && (
                  <div className="text-sm text-destructive mt-1">{errors.name}</div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Correo electrónico</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="tu@email.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="pl-10 bg-input-background border-border"
                    disabled={isLoading}
                  />
                </div>
                {errors.email && (
                  <div className="text-sm text-destructive mt-1">{errors.email}</div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Mínimo 6 caracteres"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    className="pl-10 bg-input-background border-border"
                    disabled={isLoading}
                  />
                </div>
                {errors.password && (
                  <div className="text-sm text-destructive mt-1">{errors.password}</div>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                disabled={isLoading}
              >
                {isLoading ? 'Creando cuenta...' : 'Crear cuenta'}
              </Button>
            </form>

            <div className="flex items-center justify-center">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCurrentView('main')}
                className="text-muted-foreground hover:text-primary"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                ¿Ya tienes cuenta? Inicia sesión
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (currentView === 'forgot-password') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-card border-border">
          <CardHeader className="text-center space-y-4">
            <div className="flex justify-center">
              <MusicBoxLogo size="xl" />
            </div>
            <div className="space-y-2">
              <CardTitle>Recuperar contraseña</CardTitle>
              <CardDescription>
                Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Correo electrónico</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="tu@email.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="pl-10 bg-input-background border-border"
                    disabled={isLoading}
                  />
                </div>
                {errors.email && (
                  <div className="text-sm text-destructive mt-1">{errors.email}</div>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                disabled={isLoading}
              >
                {isLoading ? 'Enviando...' : 'Enviar enlace de recuperación'}
              </Button>
            </form>

            <div className="flex items-center justify-center">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCurrentView('main')}
                className="text-muted-foreground hover:text-primary"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Volver al inicio de sesión
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-card border-border">
        <CardHeader className="text-center space-y-6">
          <div className="flex justify-center">
            <MusicBoxLogo size="2xl" />
          </div>
          <div className="space-y-3">
            <CardTitle className="text-2xl">Bienvenido a Music Box</CardTitle>
            <CardDescription className="text-lg">
              Descubre música personalizada según tu estado de ánimo
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <GoogleSetupWarning />
          
          {/* Google Login */}
          <Button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground transition-all duration-200 ease-in-out hover:scale-[1.02] active:scale-[0.98]"
          >
            <GoogleIcon />
            <span className="ml-3 text-base">
              {isLoading ? 'Conectando con Google...' : 'Continuar con Google'}
            </span>
          </Button>

          {/* Separador */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <Separator />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">o continúa con email</span>
            </div>
          </div>

          {/* Email Login Form */}
          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="tu@email.com"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="pl-10 bg-input-background border-border"
                  disabled={isLoading}
                />
              </div>
              {errors.email && (
                <div className="text-sm text-destructive mt-1">{errors.email}</div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  className="pl-10 bg-input-background border-border"
                  disabled={isLoading}
                />
              </div>
              {errors.password && (
                <div className="text-sm text-destructive mt-1">{errors.password}</div>
              )}
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                variant="link"
                onClick={() => setCurrentView('forgot-password')}
                className="p-0 h-auto text-primary hover:text-primary/80"
              >
                ¿Olvidaste tu contraseña?
              </Button>
            </div>

            <Button
              type="submit"
              className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
              disabled={isLoading}
            >
              {isLoading ? 'Iniciando sesión...' : 'Continuar'}
            </Button>
          </form>

          <div className="text-center">
            <Button
              type="button"
              variant="link"
              onClick={() => setCurrentView('signup')}
              className="text-primary hover:text-primary/80"
            >
              ¿No tienes cuenta? Crear una nueva
            </Button>
          </div>

          <div className="text-center text-xs text-muted-foreground">
            Al continuar, aceptas nuestros términos de servicio y política de privacidad
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
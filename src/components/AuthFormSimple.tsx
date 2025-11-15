import { useState } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

interface AuthFormProps {
  onAuthSuccess: (user: { email: string; name: string }) => void;
}

export function AuthFormSimple({ onAuthSuccess }: AuthFormProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = () => {
    setIsLoading(true);
    setTimeout(() => {
      onAuthSuccess({
        email: 'test@example.com',
        name: 'Usuario de Prueba'
      });
      setIsLoading(false);
    }, 500);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-card border-border">
        <CardHeader className="text-center space-y-6">
          <div className="space-y-3">
            <CardTitle className="text-2xl">Music Box</CardTitle>
            <CardDescription className="text-lg">
              Descubre música personalizada según tu estado de ánimo
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <Button
            onClick={handleLogin}
            disabled={isLoading}
            className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            {isLoading ? 'Conectando...' : 'Iniciar sesión'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
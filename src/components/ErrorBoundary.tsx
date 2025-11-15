import React from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { MusicBoxLogo } from "./MusicBoxLogo";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-card border-border">
            <CardHeader className="text-center space-y-4">
              <div className="flex justify-center">
                <MusicBoxLogo size="xl" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2 text-destructive">
                  <AlertTriangle className="w-5 h-5" />
                  <CardTitle>Oops! Algo salió mal</CardTitle>
                </div>
                <CardDescription>
                  Hubo un problema al cargar la aplicación. Esto puede deberse a una conexión lenta o un problema temporal.
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {this.state.error && (
                <div className="text-xs text-muted-foreground p-2 bg-muted rounded border-l-2 border-destructive">
                  {this.state.error.message}
                </div>
              )}
              
              <Button
                onClick={() => window.location.reload()}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Recargar aplicación
              </Button>
              
              <div className="text-center text-xs text-muted-foreground">
                Si el problema persiste, verifica tu conexión a internet
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
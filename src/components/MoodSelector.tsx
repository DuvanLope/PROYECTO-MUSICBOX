import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Heart, Zap, Coffee, Moon, Dumbbell, Car, Home, Briefcase } from "lucide-react";
import { MusicBoxLogo } from "./MusicBoxLogo";

interface MoodOption {
  id: string;
  name: string;
  icon: React.ReactNode;
  description: string;
  color: string;
}

const moodOptions: MoodOption[] = [
  {
    id: "happy",
    name: "Feliz",
    icon: <Heart className="w-5 h-5" />,
    description: "Me siento alegre y optimista",
    color: "bg-accent"
  },
  {
    id: "energetic",
    name: "Energético",
    icon: <Zap className="w-5 h-5" />,
    description: "Tengo mucha energía y motivación",
    color: "bg-accent"
  },
  {
    id: "relaxed",
    name: "Relajado",
    icon: <Coffee className="w-5 h-5" />,
    description: "Quiero algo tranquilo y calmado",
    color: "bg-primary"
  },
  {
    id: "melancholic",
    name: "Melancólico",
    icon: <Moon className="w-5 h-5" />,
    description: "Me siento reflexivo o nostálgico",
    color: "bg-primary/70"
  }
];

const activityOptions: MoodOption[] = [
  {
    id: "workout",
    name: "Ejercicio",
    icon: <Dumbbell className="w-5 h-5" />,
    description: "Voy a hacer ejercicio o entrenar",
    color: "bg-accent"
  },
  {
    id: "travel",
    name: "Viajando",
    icon: <Car className="w-5 h-5" />,
    description: "Estoy en el auto o transporte",
    color: "bg-primary"
  },
  {
    id: "home",
    name: "En Casa",
    icon: <Home className="w-5 h-5" />,
    description: "Relajándome en casa",
    color: "bg-primary/80"
  },
  {
    id: "work",
    name: "Trabajando",
    icon: <Briefcase className="w-5 h-5" />,
    description: "Necesito concentrarme en el trabajo",
    color: "bg-primary"
  }
];

interface MoodSelectorProps {
  onSelectionComplete: (mood: string, activity: string) => void;
}

export function MoodSelector({ onSelectionComplete }: MoodSelectorProps) {
  const handleSelection = (moodId: string, activityId: string) => {
    onSelectionComplete(moodId, activityId);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-5xl">
        <div className="text-center mb-10">
          <div className="flex justify-center mb-6">
            <MusicBoxLogo size="2xl" />
          </div>
          <h1 className="text-3xl font-bold mb-4 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            ¿Qué música necesitas hoy?
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Combina tu estado de ánimo con tu actividad para obtener recomendaciones musicales perfectas
          </p>
        </div>

        <Card className="border-primary/20 bg-card/80 backdrop-blur-sm">
          <CardHeader className="text-center">
            <CardTitle className="text-primary text-2xl">Selecciona tu combinación perfecta</CardTitle>
            <CardDescription>Elige un estado de ánimo y una actividad para comenzar</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {moodOptions.map((mood) => (
                activityOptions.map((activity) => (
                  <Button
                    key={`${mood.id}-${activity.id}`}
                    variant="outline"
                    className="h-auto p-6 flex flex-col items-center gap-3 hover:bg-primary hover:text-primary-foreground hover:border-primary hover:shadow-lg hover:shadow-primary/20 transition-all duration-300 border-border/50 group"
                    onClick={() => handleSelection(mood.id, activity.id)}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-lg ${mood.color} flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform`}>
                        {mood.icon}
                      </div>
                      <div className={`w-8 h-8 rounded-lg ${activity.color} flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform`}>
                        {activity.icon}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-sm">{mood.name}</div>
                      <div className="text-xs opacity-70 font-medium">{activity.name}</div>
                    </div>
                  </Button>
                ))
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6 mt-8">
          <Card className="border-primary/10 bg-card/60 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-primary flex items-center gap-2">
                <Coffee className="w-5 h-5" />
                Estados de ánimo
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              {moodOptions.map((mood) => (
                <div key={mood.id} className="flex items-center gap-3 p-3 rounded-lg bg-card/50 border border-border/30">
                  <div className={`w-8 h-8 rounded-lg ${mood.color} flex items-center justify-center text-white shadow-md`}>
                    {mood.icon}
                  </div>
                  <span className="text-sm font-medium">{mood.name}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-accent/10 bg-card/60 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-accent flex items-center gap-2">
                <Briefcase className="w-5 h-5" />
                Actividades
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              {activityOptions.map((activity) => (
                <div key={activity.id} className="flex items-center gap-3 p-3 rounded-lg bg-card/50 border border-border/30">
                  <div className={`w-8 h-8 rounded-lg ${activity.color} flex items-center justify-center text-white shadow-md`}>
                    {activity.icon}
                  </div>
                  <span className="text-sm font-medium">{activity.name}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
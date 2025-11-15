import logoImage from 'figma:asset/ecf4fb0f84dd1c54054a5a5a7b0cf041daef330a.png';

interface MusicBoxLogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
}

export function MusicBoxLogo({ className = "", showText = false, size = 'md' }: MusicBoxLogoProps) {
  const sizeClasses = {
    sm: "h-8",
    md: "h-12", 
    lg: "h-16",
    xl: "h-20",
    "2xl": "h-24",
    "3xl": "h-32",
    "4xl": "h-40"
  };

  return (
    <div className={`flex items-center ${className}`}>
      <div className="relative group">
        <img 
          src={logoImage}
          alt="Music Box - Reproductor Musical Inteligente" 
          className={`${sizeClasses[size]} w-auto object-contain transition-all duration-500 group-hover:scale-110 group-hover:drop-shadow-2xl music-box-logo-enhanced`}
          style={{
            filter: 'brightness(1.1) contrast(1.05) saturate(1.1)',
            mixBlendMode: 'normal'
          }}
        />
        {/* Efecto de resplandor mejorado */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-accent/20 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-500 pointer-events-none blur-sm"></div>
        
        {/* Efecto de partículas sutiles en hover */}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-30 transition-opacity duration-700 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-1 h-1 bg-primary rounded-full animate-pulse"></div>
          <div className="absolute top-3/4 right-1/4 w-1 h-1 bg-accent rounded-full animate-pulse delay-300"></div>
          <div className="absolute bottom-1/4 left-3/4 w-1 h-1 bg-primary/60 rounded-full animate-pulse delay-700"></div>
        </div>
      </div>
      {showText && (
        <span className="ml-4 bg-gradient-to-r from-primary via-primary/80 to-accent bg-clip-text text-transparent select-none tracking-wider">
          Music Box
        </span>
      )}
    </div>
  );
}
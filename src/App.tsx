import { useIsMobile } from './hooks/useIsMobile';
import { useCubeController } from './hooks/useCubeController';
import { DesktopApp } from './desktop/DesktopApp';
import { MobileApp } from './mobile/MobileApp';

export function App() {
  const isMobile = useIsMobile();
  const ctrl = useCubeController();

  return isMobile ? <MobileApp ctrl={ctrl} /> : <DesktopApp ctrl={ctrl} />;
}

export default App;

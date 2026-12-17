import { PanelIntro } from '../components/panels/PanelComponents.jsx';
import StationOrderBoard from '../components/panels/StationOrderBoard.jsx';
import KitchenLoadControls from '../components/panels/KitchenLoadControls.jsx';

export function BarDashboard() {
  return (
    <PanelIntro
      eyebrow="Панел 3 · Бар"
      title="Напитки за приготвяне"
      description="След приемане на поръчката тук идват само позициите, обозначени за бара."
    >
      <StationOrderBoard station="BAR" />
    </PanelIntro>
  );
}

export function KitchenDashboard() {
  return (
    <PanelIntro
      eyebrow="Панел 4 · Кухня"
      title="Кухненска опашка"
      description="След приемане на поръчката тук идват само позициите, обозначени за кухнята."
    >
      <KitchenLoadControls />
      <StationOrderBoard station="KITCHEN" />
    </PanelIntro>
  );
}

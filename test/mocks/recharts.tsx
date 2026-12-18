/**
 * Substituto do `recharts` nos testes de componentes (jsdom não calcula tamanhos, então o SVG
 * real não renderiza barras). Cada barra vira um botão acessível com o rótulo e o valor, e o
 * `fill` das `Cell` aparece em `data-fill` para testar o destaque da seleção.
 *
 * Uso: `vi.mock('recharts', () => import('<caminho>/test/mocks/recharts'));`
 */
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  type ReactElement,
  type ReactNode,
} from 'react';

interface Datum {
  label: string;
  value: number;
}

const DataContext = createContext<readonly Datum[]>([]);

export function ResponsiveContainer({ children }: { children?: ReactNode }) {
  return <div data-testid="responsive-container">{children}</div>;
}

export function BarChart({
  data = [],
  children,
}: {
  data?: readonly Datum[];
  children?: ReactNode;
}) {
  return (
    <DataContext.Provider value={data}>
      <div data-testid="bar-chart">{children}</div>
    </DataContext.Provider>
  );
}

export function Cell(_props: { fill?: string; fillOpacity?: number }) {
  return null;
}

interface BarProps {
  onClick?: (data: unknown, index: number) => void;
  children?: ReactNode;
}

export function Bar({ onClick, children }: BarProps) {
  const data = useContext(DataContext);
  const cells = Children.toArray(children).filter(
    (child): child is ReactElement<{ fill?: string; fillOpacity?: number }> =>
      isValidElement(child) && child.type === Cell,
  );
  return (
    <div>
      {data.map((datum, index) => (
        <button
          key={datum.label}
          type="button"
          aria-label={`${datum.label}: ${datum.value}`}
          data-fill={cells[index]?.props.fill}
          data-opacity={cells[index]?.props.fillOpacity}
          onClick={() => onClick?.(datum, index)}
        >
          {datum.label}
        </button>
      ))}
    </div>
  );
}

export function XAxis() {
  return null;
}
export function YAxis() {
  return null;
}
export function Tooltip() {
  return null;
}
export function CartesianGrid() {
  return null;
}
export function LabelList() {
  return null;
}

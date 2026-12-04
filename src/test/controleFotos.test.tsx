import { act, fireEvent, render, screen, cleanup } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ControleFotos from "@/components/site/ControleFotos";

function Galeria() {
  const [play, setPlay] = useState(false);
  const [foto, setFoto] = useState(0);
  return <><output aria-label="Foto atual">{foto}</output>
    <ControleFotos reproduzindo={play} aoAlternar={() => setPlay((valor) => !valor)}
      aoAvancar={() => setFoto((valor) => (valor + 1) % 3)} /></>;
}

afterEach(() => { cleanup(); vi.useRealTimers(); });
describe("reprodução das fotos", () => {
  it("só avança após clicar em play e para ao pausar", () => {
    vi.useFakeTimers();
    render(<Galeria />);
    act(() => vi.advanceTimersByTime(6000));
    expect(screen.getByLabelText("Foto atual")).toHaveTextContent("0");
    fireEvent.click(screen.getByRole("button", { name: "Reproduzir fotos" }));
    act(() => vi.advanceTimersByTime(2999));
    expect(screen.getByLabelText("Foto atual")).toHaveTextContent("0");
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByLabelText("Foto atual")).toHaveTextContent("1");
    fireEvent.click(screen.getByRole("button", { name: "Pausar fotos" }));
    act(() => vi.advanceTimersByTime(12000));
    expect(screen.getByLabelText("Foto atual")).toHaveTextContent("1");
  });
  it("encerra o temporizador ao fechar o visualizador", () => {
    vi.useFakeTimers();
    const avancar = vi.fn();
    const { unmount } = render(<ControleFotos reproduzindo aoAlternar={() => {}} aoAvancar={avancar} />);
    unmount();
    act(() => vi.advanceTimersByTime(6000));
    expect(avancar).not.toHaveBeenCalled();
  });
});
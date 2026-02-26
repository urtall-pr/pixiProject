import {
  Assets,
  ExtensionType,
  Sprite,
  type Application,
  type ExtensionMetadata,
} from "pixi.js";

export class BackgroundPlugin {
  private designWidth: number = 1600;
  private designHeight: number = 1600;
  private policy:
    | "EXACT_FIT"
    | "NO_BORDER"
    | "SHOW_ALL"
    | "FIXED_WIDTH"
    | "FIXED_HEIGHT" = "NO_BORDER";

  static extension: ExtensionMetadata = {
    type: [ExtensionType.Application],
    name: "background",
  };

  private background: Sprite | null = null;
  private app: Application | null = null;
  private originalWidth: number = 0;
  private originalHeight: number = 0;

  public init(): void {}

  public destroy(): void {
    window.removeEventListener("resize", this.handleResize.bind(this));

    if (this.background) {
      this.background.destroy();
      this.background = null;
    }
    this.app = null;
  }

  public async loadBackground(app: Application): Promise<void> {
    try {
      this.app = app;

      const texture = await Assets.load("assets/background.png");
      this.background = new Sprite(texture);

      // Сохраняем оригинальные размеры текстуры
      this.originalWidth = texture.width;
      this.originalHeight = texture.height;

      console.log(
        "Original texture loaded:",
        this.originalWidth,
        this.originalHeight
      );

      // Устанавливаем правильные размеры с сохранением пропорций
      this.setBackground();
      //   this.handleResize();

      app.stage.addChildAt(this.background, 0);
      window.addEventListener("resize", this.handleResize.bind(this));
    } catch (error) {
      console.error("Failed to load background:", error);
    }
  }

  private handleResize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const isPort = height > width;
    console.log("Window size:", width, height, "Portrait:", isPort);
    this.setBackground();
    // if (isPort) {
    //   // Портретная ориентация - фиксированная высота 1600
    //   this.setDesignResolutionSize(width, 1600, "FIXED_HEIGHT");
    // } else {
    //   // Альбомная ориентация - фиксированная ширина 1600
    //   this.setDesignResolutionSize(1600, height, "FIXED_WIDTH");
    // }
  }
  private setBackground(): void {
    if (!this.background || !this.app) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const screenWidth = this.app.screen.width;
    const screenHeight = this.app.screen.height;

    console.log(
      "Screen size for background:",
      screenWidth,
      screenHeight,
      width,
      height
    );
    console.log(
      "Original texture size:",
      this.originalWidth,
      this.originalHeight
    );

    // ВАЖНО: Background должен заполнять весь canvas без искажений
    // Используем COVER стратегию
    const scaleX = screenWidth / this.originalWidth;
    const scaleY = screenHeight / this.originalHeight;
    const scale = Math.max(scaleX, scaleY); // Cover - заполнить весь canvas

    this.background.width = this.originalWidth * scale;
    this.background.height = this.originalHeight * scale;

    // Центрируем
    this.background.x = (screenWidth - this.background.width) / 2;
    this.background.y = (screenHeight - this.background.height) / 2;

    console.log(
      "Background scaled to:",
      this.background.width,
      this.background.height,
      scale
    );
    console.log("Background position:", this.background.x, this.background.y);
  }

  public setDesignResolutionSize(
    width: number,
    height: number,
    policy:
      | "EXACT_FIT"
      | "NO_BORDER"
      | "SHOW_ALL"
      | "FIXED_WIDTH"
      | "FIXED_HEIGHT" = "NO_BORDER"
  ): void {
    this.designWidth = width;
    this.designHeight = height;
    this.policy = policy;
    this.resizeViewPort();
  }

  private resizeViewPort(): void {
    if (!this.app) return;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let canvasWidth: number, canvasHeight: number;

    switch (this.policy) {
      case "EXACT_FIT":
        canvasWidth = this.designWidth;
        canvasHeight = this.designHeight;
        break;

      case "NO_BORDER":
        const scaleX = viewportWidth / this.designWidth;
        const scaleY = viewportHeight / this.designHeight;
        const scale = Math.max(scaleX, scaleY);
        canvasWidth = this.designWidth * scale;
        canvasHeight = this.designHeight * scale;
        break;

      case "SHOW_ALL":
        const scaleX2 = viewportWidth / this.designWidth;
        const scaleY2 = viewportHeight / this.designHeight;
        const minScale = Math.min(scaleX2, scaleY2);
        canvasWidth = this.designWidth * minScale;
        canvasHeight = this.designHeight * minScale;
        break;

      case "FIXED_WIDTH":
        // Фиксированная ширина, высота пропорциональна
        canvasWidth = this.designWidth;
        const aspectRatio = this.designHeight / this.designWidth;
        canvasHeight = viewportHeight; // Используем высоту viewport
        break;

      case "FIXED_HEIGHT":
        // Фиксированная высота, ширина пропорциональна
        const aspectRatio2 = this.designWidth / this.designHeight;
        canvasWidth = viewportWidth; // Используем ширину viewport
        canvasHeight = this.designHeight;
        break;
    }

    // Изменяем размер рендерера
    this.app.renderer.resize(canvasWidth, canvasHeight);

    // Настраиваем отображение canvas
    this.app.canvas.style.width = `${viewportWidth}px`;
    this.app.canvas.style.height = `${viewportHeight}px`;
    this.app.canvas.style.position = "absolute";
    this.app.canvas.style.left = "50%";
    this.app.canvas.style.top = "50%";

    // Вычисляем масштаб для центрирования
    const finalScaleX = viewportWidth / canvasWidth;
    const finalScaleY = viewportHeight / canvasHeight;

    this.app.canvas.style.transform = `translate(-50%, -50%) scale(${finalScaleX}, ${finalScaleY})`;

    console.log(
      `Design: ${this.designWidth}x${this.designHeight}, Viewport: ${viewportWidth}x${viewportHeight}, Canvas: ${canvasWidth}x${canvasHeight}, Policy: ${this.policy}`
    );
  }
}

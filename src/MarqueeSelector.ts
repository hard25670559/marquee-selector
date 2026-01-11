export interface MarqueeSelectorOptions {
  /**
   * 容器元素的實例或選擇器字串
   * 這是滑鼠事件監聽的目標，也是計算相對座標的基準。
   */
  container: HTMLElement | string;

  /**
   * 允許文字選取的元素選擇器（這些元素上不會啟動框選，可以正常反白複製文字）
   * 例如: ['p', '.text-content', '[contenteditable]']
   * 預設會自動包含: input, textarea, [contenteditable]
   */
  allowTextSelectionOn?: string[];
}

export interface MarqueeTargetConfig {
  /**
   * 可以是單一或多個 CSS 選擇器，或直接傳入 HTMLElement（或其陣列）。
   */
  selector: string | string[] | HTMLElement | HTMLElement[];

  /**
   * 專屬於此目標的選取變化回調。
   */
  onSelectionChange?: (selectedElements: HTMLElement[]) => void;

  /**
   * 框選開始時的回調函式
   * 在滑鼠按下並開始框選時觸發，會傳入點擊的目標元素
   */
  onSelectionStart?: (targetElement: HTMLElement) => void;

  /**
   * 框選結束時的回調函式
   * 在滑鼠放開、框選框消失時觸發，會傳入該 target 當前被選取的元素陣列
   */
  onSelectionEnd?: (selectedElements: HTMLElement[]) => void;

  /**
   * 當框選結束後,使用者點擊空白處(非該 target 元素)時的回調函式
   * 會傳入當前被選取的元素陣列
   * 使用者可以在此回調中決定是否清除選取、執行其他操作等
   */
  onClearClick?: (selectedElements: HTMLElement[]) => void;
}

export default class MarqueeSelector {
  private container: HTMLElement;
  private enabled: boolean;
  private targets: MarqueeTargetConfig[] = [];
  private targetSelectionCache = new WeakMap<
    MarqueeTargetConfig,
    HTMLElement[]
  >();
  private allowTextSelectionSelectors: string[];

  private isSelecting: boolean = false;
  private hasStarted: boolean = false; // 追蹤是否真正開始框選（移動過滑鼠）
  private isClearClickListenerActive: boolean = false; // 追蹤清除點擊事件是否已綁定
  private selectionStart: { x: number; y: number } = { x: 0, y: 0 };
  private selectionCurrent: { x: number; y: number } = { x: 0, y: 0 };

  private selectionBox: HTMLElement;
  private _onMouseMove = this.onMouseMove.bind(this);
  private _onMouseUp = this.onMouseUp.bind(this);
  private _onMouseDown = this.onMouseDown.bind(this);
  private _onClearClick = this.onClearClick.bind(this);

  constructor(options: MarqueeSelectorOptions) {
    // 1. 解析容器
    if (typeof options.container === "string") {
      const el = document.querySelector(options.container);
      if (!el) throw new Error(`Container not found: ${options.container}`);
      this.container = el as HTMLElement;
    } else {
      this.container = options.container;
    }

    this.enabled = false;

    // 預設允許在這些元素上進行文字選取
    const defaultTextSelectors = [
      "input",
      "textarea",
      "[contenteditable]",
      "pre",
      "code",
    ];
    this.allowTextSelectionSelectors = [
      ...defaultTextSelectors,
      ...(options.allowTextSelectionOn || []),
    ];

    // 2. 初始化選取框元素
    this.selectionBox = document.createElement("div");
    this.initSelectionBox();

    // 3. 綁定事件
    this.container.addEventListener("mousedown", this._onMouseDown);

    // 確保容器定位非 static，以便選取框絕對定位
    const style = window.getComputedStyle(this.container);
    if (style.position === "static") {
      this.container.style.position = "relative";
    }
  }

  private initSelectionBox() {
    // 套用 CSS class
    this.selectionBox.className = "marquee-selection-box";

    // 將選取框放入容器
    this.container.appendChild(this.selectionBox);
  }

  private onMouseDown(event: MouseEvent) {
    if (!this.enabled) return;
    if (event.button !== 0) return; // 僅限左鍵

    const target = event.target as HTMLElement;

    // 檢查是否應該優先處理文字選取或拖拽（都優先於框選）
    if (
      this.isTextSelectionAllowed(target) ||
      target.draggable ||
      target.closest('[draggable="true"]')
    ) {
      return; // 允許文字選取或拖拽，不啟動框選
    }

    // 取得相對於 Container 的座標 (考慮 scroll)
    const rect = this.container.getBoundingClientRect();
    const startX = event.clientX - rect.left + this.container.scrollLeft;
    const startY = event.clientY - rect.top + this.container.scrollTop;

    this.selectionStart = { x: startX, y: startY };
    this.selectionCurrent = { x: startX, y: startY };

    this.isSelecting = true;
    this.hasStarted = false; // 重置框選開始狀態
    this.updateBoxStyle();
    this.selectionBox.classList.add("active");

    // --- 關閉反白機制（user-select: none）---
    document.body.classList.add("disable-user-select");

    // 註冊全域監聽
    window.addEventListener("mousemove", this._onMouseMove);
    window.addEventListener("mouseup", this._onMouseUp);
  }

  private onMouseMove(event: MouseEvent) {
    if (!this.isSelecting) return;

    // 第一次移動時，觸發 onSelectionStart
    if (!this.hasStarted) {
      this.hasStarted = true;
      const target = event.target as HTMLElement;
      for (const cfg of this.targets) {
        if (cfg.onSelectionStart) {
          cfg.onSelectionStart(target);
        }
      }
    }

    // 計算當前相對於 Container 的座標
    const rect = this.container.getBoundingClientRect();
    const currentX = event.clientX - rect.left + this.container.scrollLeft;
    const currentY = event.clientY - rect.top + this.container.scrollTop;

    this.selectionCurrent = { x: currentX, y: currentY };

    this.updateBoxStyle();
    this.updateSelection();
  }

  private onMouseUp() {
    if (this.isSelecting) {
      this.isSelecting = false;

      this.selectionBox.classList.remove("active");

      // 只有當真正開始框選時（有移動過滑鼠）才觸發 onSelectionEnd
      if (this.hasStarted) {
        // 觸發每個 target 的框選結束回調
        for (const cfg of this.targets) {
          if (cfg.onSelectionEnd) {
            const selectedElements = this.targetSelectionCache.get(cfg) ?? [];
            cfg.onSelectionEnd(selectedElements);
          }
        }

        // 檢查是否有任何 target 配置了 onClearClick 且有選取項目
        const hasAnyClearClickHandler = this.targets.some((cfg) => {
          if (!cfg.onClearClick) return false;
          const selection = this.targetSelectionCache.get(cfg) ?? [];
          return selection.length > 0;
        });

        // 如果有且尚未綁定事件，動態綁定 click 事件
        if (hasAnyClearClickHandler && !this.isClearClickListenerActive) {
          setTimeout(() => {
            this.container.addEventListener("click", this._onClearClick);
            this.isClearClickListenerActive = true;
          }, 0);
        }
      }
    }

    window.removeEventListener("mousemove", this._onMouseMove);
    window.removeEventListener("mouseup", this._onMouseUp);

    // --- 恢復反白機制（user-select: auto）---
    document.body.classList.remove("disable-user-select");
  }

  private onClearClick(event: MouseEvent) {
    const target = event.target as HTMLElement;

    // 檢查每個 target，如果註冊了 onClearClick 且有選取項目
    for (const cfg of this.targets) {
      if (!cfg.onClearClick) continue;

      const currentSelection = this.targetSelectionCache.get(cfg) ?? [];
      if (currentSelection.length === 0) continue;

      // 檢查點擊的元素是否在該 target 的選取範圍內
      const isClickOnTarget = currentSelection.some(
        (el) => el === target || el.contains(target)
      );

      // 如果點擊在空白處（不是該 target），觸發 onClearClick 回調
      if (!isClickOnTarget) {
        cfg.onClearClick(currentSelection);
        // 清空該 target 的選取快取，避免重複觸發
        this.targetSelectionCache.set(cfg, []);
      }
    }

    // 無論如何都移除事件監聽器（這個監聽器的目的就是等待一次點擊）
    this.container.removeEventListener("click", this._onClearClick);
    this.isClearClickListenerActive = false;
  }

  private updateBoxStyle() {
    const left = Math.min(this.selectionStart.x, this.selectionCurrent.x);
    const top = Math.min(this.selectionStart.y, this.selectionCurrent.y);
    const width = Math.abs(this.selectionCurrent.x - this.selectionStart.x);
    const height = Math.abs(this.selectionCurrent.y - this.selectionStart.y);

    const styleObj = {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    };

    // 更新內部元素(即使未 append 也不會報錯)
    Object.assign(this.selectionBox.style, styleObj);
  }

  /**
   * 更新選取狀態，執行碰撞檢測
   *
   * 此方法會：
   * 1. 將框選框的相對座標轉換為 Client 座標
   * 2. 遍歷所有 target 的候選元素
   * 3. 使用 AABB 碰撞檢測判斷元素是否與框選框相交
   * 4. 比較新舊選取狀態，若有變化則更新快取並觸發 onSelectionChange 回調
   */
  private updateSelection() {
    // 碰撞檢測需要用 Client Coordinates 比較準確 (因為 getBoundingClientRect 也是 Client Coords)
    // 但我們的 selectionStart/Current 是相對座標。
    // 所以我們要把 Box 轉回 Client 座標，或者把 元素的 Rect 轉成相對座標。
    // 這裡我們把 Box 轉回 Client 座標來跟元素的 getBoundingClientRect 比對。

    // 先算出 Box 的相對座標
    const relLeft = Math.min(this.selectionStart.x, this.selectionCurrent.x);
    const relTop = Math.min(this.selectionStart.y, this.selectionCurrent.y);
    const relWidth = Math.abs(this.selectionCurrent.x - this.selectionStart.x);
    const relHeight = Math.abs(this.selectionCurrent.y - this.selectionStart.y);

    const containerRect = this.container.getBoundingClientRect();

    // 轉換成與 getBoundingClientRect 一致的 Client 座標
    // ClientX = RelX - Scroll + ContainerLeft
    const boxClientLeft =
      relLeft - this.container.scrollLeft + containerRect.left;
    const boxClientTop = relTop - this.container.scrollTop + containerRect.top;
    const boxClientRight = boxClientLeft + relWidth;
    const boxClientBottom = boxClientTop + relHeight;

    for (const cfg of this.targets) {
      const candidates = this.resolveCandidates(cfg.selector);
      const selectedForTarget: HTMLElement[] = [];

      for (const el of candidates) {
        const elRect = el.getBoundingClientRect();
        const isIntersecting = !(
          elRect.right < boxClientLeft ||
          elRect.left > boxClientRight ||
          elRect.bottom < boxClientTop ||
          elRect.top > boxClientBottom
        );

        if (isIntersecting) {
          selectedForTarget.push(el);
        }
      }

      const lastForTarget = this.targetSelectionCache.get(cfg) ?? [];
      const targetChanged =
        selectedForTarget.length !== lastForTarget.length ||
        selectedForTarget.some((el, i) => el !== lastForTarget[i]);

      if (targetChanged) {
        this.targetSelectionCache.set(cfg, [...selectedForTarget]);
        if (cfg.onSelectionChange) {
          cfg.onSelectionChange(selectedForTarget);
        }
      }
    }
  }

  public enable() {
    this.enabled = true;
  }

  public disable() {
    this.enabled = false;
  }

  public isEnabled() {
    return this.enabled;
  }

  // 公開方法：動態新增目標設定
  public addTarget(config: MarqueeTargetConfig) {
    this.targets.push({
      selector: config.selector,
      onSelectionChange: config.onSelectionChange,
      onSelectionStart: config.onSelectionStart,
      onSelectionEnd: config.onSelectionEnd,
      onClearClick: config.onClearClick,
    });
  }

  // 公開方法：銷毀
  public destroy() {
    this.container.removeEventListener("mousedown", this._onMouseDown);
    this.container.removeEventListener("click", this._onClearClick);
    window.removeEventListener("mousemove", this._onMouseMove);
    window.removeEventListener("mouseup", this._onMouseUp);

    if (this.selectionBox.parentNode) {
      this.selectionBox.parentNode.removeChild(this.selectionBox);
    }
  }

  private resolveCandidates(
    selector: string | string[] | HTMLElement | HTMLElement[]
  ): HTMLElement[] {
    if (typeof selector === "string") {
      return Array.from(
        this.container.querySelectorAll(selector)
      ) as HTMLElement[];
    }

    if (selector instanceof HTMLElement) {
      return [selector];
    }

    if (Array.isArray(selector) && selector.length > 0) {
      if (typeof selector[0] === "string") {
        const combined = (selector as string[]).join(",");
        return Array.from(
          this.container.querySelectorAll(combined)
        ) as HTMLElement[];
      }

      return selector as HTMLElement[];
    }

    return [];
  }

  /**
   * 檢查是否應該允許在目標元素上進行文字選取
   */
  private isTextSelectionAllowed(target: HTMLElement): boolean {
    // 檢查是否匹配允許文字選取的選擇器
    for (const selector of this.allowTextSelectionSelectors) {
      if (target.matches(selector) || target.closest(selector)) {
        return true;
      }
    }

    // 檢查元素是否有文字內容且沒有明確禁用 user-select
    const computedStyle = window.getComputedStyle(target);
    if (computedStyle.userSelect !== "none" && target.childNodes.length > 0) {
      // 檢查是否包含文字節點
      for (const node of Array.from(target.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
          return true;
        }
      }
    }

    return false;
  }
}

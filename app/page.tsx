'use client';
/* oxlint-disable next/no-img-element -- original-resolution assets are captured directly into the exported PDF */

import { type Ref, useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Check, Download, LoaderCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { parseCardData } from '@/lib/card-parser';
import { loadPingFangPaths, type PathFace } from '@/lib/pingfang';
import { chineseAddressRuns } from '@/lib/chinese-address';
import { englishAddress } from '@/lib/english-address';
import {
  CardManagement,
  type ManagementHandle,
} from '@/components/card-management';

type Template = 'english' | 'chinese';
type CardData = {
  name: string;
  title: string;
  phone: string;
  email: string;
  address: string;
};
type ExportState =
  | 'idle'
  | 'pdf-working'
  | 'png-working'
  | 'pdf-done'
  | 'png-done'
  | 'error';
type TranslationState = 'idle' | 'working' | 'done' | 'error';
type SavePickerWindow = Window & {
  showSaveFilePicker?: (options: {
    suggestedName: string;
    types: Array<{
      description: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<FileSystemFileHandle>;
};

const assetPrefix = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const assetUrl = (path: string) => `${assetPrefix}${path}`;

const defaults: Record<Template, CardData> = {
  english: {
    name: 'Ruiming Zhang',
    title: 'Marketing Director',
    phone: '+86 13800008888',
    email: 'ruiming.zhang@lightwheel.ai',
    address: '2445 Augustine Dr Santa Clara, CA 95054',
  },
  chinese: {
    name: '张瑞明',
    title: '市场总监',
    phone: '13800008888',
    email: 'ruiming.zhang@lightwheel.ai',
    address:
      '北京市海淀区中关村(海淀)具身智能创新产业园B座6层\n上海市嘉定区于田大厦3楼',
  },
};

function OutlinedContact({
  text,
  x,
  y,
  fontSize,
  fill,
  horizontalScale = 1,
}: {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  fill: string;
  horizontalScale?: number;
}) {
  const [face, setFace] = useState<PathFace>();
  useEffect(() => {
    let active = true;
    loadPingFangPaths(assetUrl)
      .then((fonts) => {
        if (active) setFace(fonts.regular);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  if (!face)
    return (
      <text
        transform={`translate(${x} ${y}) scale(${horizontalScale} 1)`}
        fontSize={fontSize}
        fontFamily="PingFang SC"
        fill={fill}
        data-font-ready="false"
      >
        {text}
      </text>
    );
  const scale = fontSize / face.unitsPerEm;
  let cursor = 0;
  return (
    <g
      fill={fill}
      data-font-ready="true"
      aria-label={text}
      transform={`translate(${x} ${y}) scale(${scale * horizontalScale} ${scale})`}
    >
      {Array.from(text).map((char, index) => {
        const glyph = face.glyphs[char] ?? face.glyphs['?'];
        const x = cursor;
        cursor += glyph?.advance ?? face.unitsPerEm * 0.6;
        return (
          <path
            key={index}
            d={glyph?.path || ''}
            transform={`translate(${x} 0)`}
          />
        );
      })}
    </g>
  );
}

function BusinessCard({
  template,
  data,
  cardRef,
}: {
  template: Template;
  data: CardData;
  cardRef?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={cardRef}
      className={`business-card card-${template}`}
      data-template={template}
    >
      <img
        aria-hidden="true"
        className="template-sheet"
        src={assetUrl(`/templates/${template}-template.svg?v=ai-20261123b`)}
        alt=""
      />
      <svg
        className="card-overlay"
        viewBox={
          template === 'english'
            ? '5.669 5.669 660.107 814.601'
            : '0 0 266.457 329.39'
        }
        preserveAspectRatio="none"
      >
        {template === 'english' ? (
          <g transform="translate(5.669 5.669) scale(2.477349 2.477346)">
            <OutlinedContact
              text={data.address.split('\n', 1)[0]}
              x={englishAddress.x}
              y={englishAddress.baseline}
              fontSize={englishAddress.fontSize}
              horizontalScale={englishAddress.horizontalScale}
              fill="#241c1a"
            />
          </g>
        ) : (
          data.address
            .split('\n')
            .slice(0, 2)
            .flatMap(chineseAddressRuns)
            .map(({ text, x, y }, index) => (
              <text
                key={index}
                transform={`translate(${x} ${y}) scale(.97 1)`}
                fontFamily="IBM Plex Sans SC, sans-serif"
                fontSize={5.2}
                fontWeight="400"
                fill="#241c1a"
              >
                {text}
              </text>
            ))
        )}
        {template === 'english' ? (
          <>
            <text
              className="english-primary"
              x="61.561"
              y="224.86"
              fill="#143e8d"
              fontFamily="PingFang SC, PingFang TC, sans-serif"
              fontSize="21.0575"
              fontWeight="500"
            >
              {data.name}
            </text>
            <text
              className="english-primary"
              x="61.561"
              y="249.624"
              fill="#143e8d"
              fontFamily="PingFang SC, PingFang TC, sans-serif"
              fontSize="21.0575"
              fontWeight="500"
            >
              {data.title}
            </text>
            <text
              className="english-contact english-phone"
              x="91.339"
              y="312.005"
              fill="#241c1a"
              fontFamily="PingFang SC, PingFang TC, sans-serif"
              fontSize="14.8641"
              fontWeight="400"
            >
              {data.phone}
            </text>
            <text
              className="english-contact english-email"
              x="91.340"
              y="345.089"
              fill="#241c1a"
              fontFamily="PingFang SC, PingFang TC, sans-serif"
              fontSize="14.8641"
              fontWeight="400"
            >
              {data.email}
            </text>
          </>
        ) : (
          <>
            <text
              className="chinese-primary"
              x="22.9243"
              y="77.6303"
              fill="#0e3480"
              fontFamily="IBM Plex Sans SC, sans-serif"
              fontSize="10.7939"
              fontWeight="500"
            >
              {data.name}
            </text>
            <text
              className="chinese-primary"
              x="22.5913"
              y="96.9027"
              fill="#0e3480"
              fontFamily="IBM Plex Sans SC, sans-serif"
              fontSize="10.7939"
              fontWeight="500"
            >
              {data.title}
            </text>
            <text
              className="chinese-contact chinese-phone"
              x="34.5825"
              y="123.5356"
              fill="#241c1a"
              fontFamily="IBM Plex Sans SC, sans-serif"
              fontSize="5.5"
              fontWeight="400"
            >
              {data.phone}
            </text>
            <OutlinedContact
              text={data.email}
              x={34.5825}
              y={136.7699}
              fontSize={5.5}
              fill="#221714"
            />
          </>
        )}
      </svg>
    </div>
  );
}

export default function Home() {
  const [template, setTemplate] = useState<Template>('chinese');
  const [values, setValues] = useState<Record<Template, CardData>>(defaults);
  const [bulk, setBulk] = useState('');
  const [editRevision, setEditRevision] = useState(0);
  const [exportState, setExportState] = useState<ExportState>('idle');
  const [translationState, setTranslationState] =
    useState<TranslationState>('idle');
  const exportRef = useRef<HTMLDivElement>(null);
  const managementRef = useRef<ManagementHandle>(null);
  const translationRequestRef = useRef(0);
  const translationAbortRef = useRef<AbortController | null>(null);
  const data = values[template];
  const templateLabel = useMemo(
    () => (template === 'english' ? '英文名片预览' : '中文名片预览'),
    [template],
  );
  const isExporting =
    exportState === 'pdf-working' || exportState === 'png-working';

  function update(field: keyof CardData, value: string) {
    setEditRevision((n) => n + 1);
    if (
      translationState === 'working' &&
      (field === 'name' || field === 'title')
    ) {
      translationRequestRef.current += 1;
      translationAbortRef.current?.abort();
      setTranslationState('idle');
    }
    setValues((current) => ({
      ...current,
      [template]: { ...current[template], [field]: value },
    }));
  }

  async function switchTemplate(nextTemplate: Template) {
    if (nextTemplate === template) return;

    const sourceTemplate = template;
    const sourceData = values[sourceTemplate];
    const requestId = translationRequestRef.current + 1;
    translationRequestRef.current = requestId;
    translationAbortRef.current?.abort();
    const controller = new AbortController();
    translationAbortRef.current = controller;

    setTemplate(nextTemplate);
    setEditRevision((n) => n + 1);
    // Copy this person's contacts as well, never mix with the other template's example.
    setValues((current) => ({
      ...current,
      [nextTemplate]: { ...sourceData, address: current[nextTemplate].address },
    }));
    if (!sourceData.name.trim() && !sourceData.title.trim()) {
      setTranslationState('idle');
      return;
    }
    setTranslationState('working');

    try {
      const { translateName, translateTitle } =
        await import('@/lib/translator');
      const applyTranslatedField = (field: 'name' | 'title', value: string) => {
        if (translationRequestRef.current !== requestId) return value;
        setValues((current) => ({
          ...current,
          [nextTemplate]: { ...current[nextTemplate], [field]: value },
        }));
        return value;
      };
      const [nameResult, titleResult] = await Promise.allSettled([
        translateName(
          sourceData.name,
          sourceTemplate,
          nextTemplate,
          controller.signal,
        ).then((value) => applyTranslatedField('name', value)),
        translateTitle(
          sourceData.title,
          sourceTemplate,
          nextTemplate,
          controller.signal,
        ).then((value) => applyTranslatedField('title', value)),
      ]);

      if (translationRequestRef.current !== requestId) return;

      setValues((current) => ({
        ...current,
        [nextTemplate]: {
          ...current[nextTemplate],
          name:
            nameResult.status === 'fulfilled'
              ? nameResult.value
              : sourceData.name,
          title:
            titleResult.status === 'fulfilled'
              ? titleResult.value
              : sourceData.title,
        },
      }));

      setEditRevision((n) => n + 1);
      const succeeded =
        nameResult.status === 'fulfilled' && titleResult.status === 'fulfilled';
      setTranslationState(succeeded ? 'done' : 'error');
      window.setTimeout(() => {
        if (translationRequestRef.current === requestId) {
          setTranslationState('idle');
        }
      }, 2600);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (translationRequestRef.current === requestId) {
        setTranslationState('error');
      }
    }
  }

  function recognize(value: string) {
    setEditRevision((n) => n + 1);
    setBulk(value);
    const parsed = parseCardData(value);

    setValues((current) => ({
      ...current,
      [template]: {
        name: parsed.name ?? defaults[template].name,
        title: parsed.title ?? defaults[template].title,
        phone: parsed.phone ?? defaults[template].phone,
        email: parsed.email ?? defaults[template].email,
        address: data.address,
      },
    }));
  }

  function safeFileName() {
    return (data.name || 'Lightwheel').trim().replace(/[\\/:*?"<>|]+/g, '-');
  }

  async function renderCard() {
    if (!exportRef.current) throw new Error('Export card is not ready.');
    await document.fonts.ready;
    await loadPingFangPaths(assetUrl);
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    if (exportRef.current.querySelector('[data-font-ready="false"]')) {
      throw new Error('名片字体尚未加载完成，请稍后重试。');
    }
    return toPng(exportRef.current, {
      cacheBust: true,
      pixelRatio: 3.2,
      backgroundColor: '#ffffff',
    });
  }

  function selectSaveLocation(
    fileName: string,
    description: string,
    mimeType: string,
    extension: string,
  ): Promise<FileSystemFileHandle | undefined> {
    const savePicker = (window as SavePickerWindow).showSaveFilePicker;

    if (savePicker) {
      return savePicker.call(window, {
        suggestedName: fileName,
        types: [
          {
            description,
            accept: { [mimeType]: [extension] },
          },
        ],
      });
    }

    return Promise.resolve(undefined);
  }

  async function saveBlob(
    blob: Blob,
    fileName: string,
    fileHandle?: FileSystemFileHandle,
  ) {
    if (fileHandle) {
      const writable = await fileHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = fileName;
    link.href = url;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleExportError(error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      setExportState('idle');
      return;
    }
    console.error(error);
    setExportState('error');
  }

  async function exportPdf() {
    if (!exportRef.current || isExporting) return;

    setExportState('pdf-working');
    const recordDownload = managementRef.current?.prepareDownload();
    try {
      const fileName = `${safeFileName()}-${template}-business-card.pdf`;
      const fileHandle = await selectSaveLocation(
        fileName,
        '矢量 PDF 文件',
        'application/pdf',
        '.pdf',
      );
      const { createVectorCardPdf } = await import('@/lib/vector-pdf');
      const pdf = await createVectorCardPdf({ template, data, assetUrl });
      await saveBlob(pdf, fileName, fileHandle);
      await recordDownload?.(data, template, 'pdf');
      setExportState('pdf-done');
      window.setTimeout(() => setExportState('idle'), 2200);
    } catch (error) {
      handleExportError(error);
    }
  }

  async function exportPng() {
    if (!exportRef.current || isExporting) return;

    setExportState('png-working');
    const recordDownload = managementRef.current?.prepareDownload();
    try {
      const fileName = `${safeFileName()}-${template}-business-card.png`;
      const fileHandle = await selectSaveLocation(
        fileName,
        'PNG 图片',
        'image/png',
        '.png',
      );
      const image = await renderCard();
      const imageBlob = await fetch(image).then((response) => response.blob());
      await saveBlob(imageBlob, fileName, fileHandle);
      await recordDownload?.(data, template, 'png');
      setExportState('png-done');
      window.setTimeout(() => setExportState('idle'), 2200);
    } catch (error) {
      handleExportError(error);
    }
  }

  return (
    <main className="app-root min-h-screen bg-background text-foreground">
      <header className="app-header bg-white">
        <div className="flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <img
              src={assetUrl('/lightwheel.svg')}
              alt="Lightwheel"
              className="h-7 w-auto"
            />
            <span className="hidden h-5 w-px bg-[#dfe4ec] sm:block" />
            <span className="hidden text-sm font-medium text-[#697386] sm:block">
              Business Card
            </span>
          </div>
          <CardManagement
            ref={managementRef}
            current={data}
            editRevision={editRevision}
            translating={translationState === 'working'}
            template={template}
            onUse={(record, nextTemplate) => {
              translationRequestRef.current += 1;
              translationAbortRef.current?.abort();
              setTranslationState('idle');
              setBulk('');
              setTemplate(nextTemplate);
              setValues((currentValues) => ({
                ...currentValues,
                [nextTemplate]: {
                  name: record.name,
                  title: record.title,
                  phone: record.phone,
                  email: record.email,
                  address: defaults[nextTemplate].address,
                },
              }));
            }}
          />
        </div>
      </header>

      <div className="app-shell px-5 sm:px-8">
        <div className="workspace-content mx-auto max-w-7xl">
          <div className="workspace-grid grid gap-5 py-6 lg:grid-cols-2">
            <section className="editor-panel" style={{ overflowY: 'auto' }}>
              <div className="mb-4">
                <h1 className="text-2xl font-semibold tracking-[-0.025em]">
                  自动生成名片
                </h1>
                <p className="mt-2 text-sm leading-6 text-[#697386]">
                  输入信息后，模板将自动同步。也可以粘贴整段信息进行识别。
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex min-h-5 items-center justify-between gap-3">
                  <Label htmlFor="template">模板</Label>
                  <output
                    className={`flex items-center gap-1.5 text-right text-xs ${
                      translationState === 'error'
                        ? 'text-[#b4232f]'
                        : 'text-[#697386]'
                    }`}
                  >
                    {translationState === 'working' ? (
                      <LoaderCircle className="size-3.5 animate-spin" />
                    ) : translationState === 'done' ? (
                      <Check className="size-3.5" />
                    ) : null}
                    {translationState === 'idle'
                      ? ''
                      : translationState === 'working'
                        ? '正在翻译姓名和职位…'
                        : translationState === 'done'
                          ? '已自动翻译'
                          : '部分内容翻译失败，请手动检查'}
                  </output>
                </div>
                <NativeSelect
                  id="template"
                  className="w-full"
                  value={template}
                  onChange={(event) =>
                    void switchTemplate(event.target.value as Template)
                  }
                >
                  <NativeSelectOption value="chinese">
                    中文模板
                  </NativeSelectOption>
                  <NativeSelectOption value="english">
                    英文模板
                  </NativeSelectOption>
                </NativeSelect>
              </div>

              <div className="mt-4">
                <Textarea
                  aria-label="智能识别"
                  value={bulk}
                  onChange={(event) => recognize(event.target.value)}
                  placeholder={
                    '智能识别：输入或粘贴姓名、职位、电话和邮箱\n支持用换行或逗号分隔，将自动填入下方'
                  }
                  className="min-h-36 resize-none rounded-2xl bg-accent px-5 py-4 text-base leading-7"
                />
              </div>

              <div className="my-4 h-px bg-[#e5e9f0]" />

              <div className="grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ['name', '名字'],
                    ['title', '职位'],
                    ['phone', '电话'],
                    ['email', '邮箱'],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field} className="space-y-2">
                    <Label htmlFor={field}>{label}</Label>
                    <Input
                      id={field}
                      value={data[field]}
                      placeholder={defaults[template][field]}
                      onChange={(event) => update(field, event.target.value)}
                      className="h-10 bg-white"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="address">地址</Label>
                  <Textarea
                    id="address"
                    rows={2}
                    value={data.address}
                    placeholder={defaults[template].address}
                    onChange={(event) => update('address', event.target.value)}
                    className="min-h-16 resize-none"
                  />
                </div>
                <Button
                  type="button"
                  className="h-11"
                  onClick={exportPdf}
                  disabled={isExporting}
                >
                  {exportState === 'pdf-working' ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : exportState === 'pdf-done' ? (
                    <Check className="size-4" />
                  ) : (
                    <Download className="size-4" />
                  )}
                  {exportState === 'pdf-working'
                    ? '正在生成…'
                    : exportState === 'pdf-done'
                      ? '已下载'
                      : '矢量 PDF 下载'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="export-secondary-button h-11"
                  onClick={exportPng}
                  disabled={isExporting}
                >
                  {exportState === 'png-working' ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : exportState === 'png-done' ? (
                    <Check className="size-4" />
                  ) : (
                    <Download className="size-4" />
                  )}
                  {exportState === 'png-working'
                    ? '正在生成…'
                    : exportState === 'png-done'
                      ? '已下载'
                      : 'PNG下载'}
                </Button>
              </div>
              {exportState === 'error' && (
                <p className="mt-2 text-center text-xs text-[#b4232f]">
                  生成失败，请刷新页面后重试。
                </p>
              )}
              <p className="mt-2 text-center text-xs leading-5 text-[#697386]">
                PDF 全部转曲且不含位图；PNG 为 3.2 倍高清输出
                <br />
                下载时会弹出保存位置选择（不支持时按浏览器设置下载）
              </p>
            </section>

            <section className="preview-panel">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">{templateLabel}</h2>
                </div>
              </div>
              <div className="preview-stage">
                <div className="preview-item">
                  <BusinessCard template={template} data={data} />
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      <div className="export-rack" aria-hidden="true">
        <BusinessCard template={template} data={data} cardRef={exportRef} />
      </div>
    </main>
  );
}

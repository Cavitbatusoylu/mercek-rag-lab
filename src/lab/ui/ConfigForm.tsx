import type { ReactNode } from 'react';
import { pipelineParams, resolveConfig, type ComponentChoice, type PipelineConfig } from '../../core/pipeline/config';
import type { ParamSpec, ParamValue } from '../../core/params';
import type { Registry } from '../../core/registry';
import type { ImplementationKind } from '../../core/types';
import { Button } from '../../ui/Button';
import { ImplementationBadge } from '../../ui/ImplementationBadge';
import { REGISTRIES } from '../runs';
import { ParamControl } from './ParamControl';

type SettingKey = 'k' | 'minScore' | 'minCoverage';
type Part = 'chunker' | 'retriever' | 'reranker' | 'generator';

interface ComponentLike {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly implementation: ImplementationKind;
  readonly params: readonly ParamSpec[];
}

interface ConfigFormProps {
  config: PipelineConfig;
  onChange: (config: PipelineConfig) => void;
  /** Configuration that "Varsayılanlara dön" restores. */
  defaults: PipelineConfig;
  idPrefix: string;
  /**
   * Threshold to use after switching to another retriever; undefined takes
   * that retriever's own default. Thresholds do not carry over between
   * retrievers because their score scales differ.
   */
  minScoreFor?: (retrieverId: string) => number | undefined;
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-3 text-xs font-semibold text-ink-muted">{title}</legend>
      {children}
    </fieldset>
  );
}

function ComponentPicker<T extends ComponentLike>({
  registry,
  choice,
  name,
  onChoose,
  onParam,
}: {
  registry: Registry<T>;
  choice: ComponentChoice;
  name: string;
  onChoose: (id: string) => void;
  onParam: (key: string, value: ParamValue) => void;
}) {
  const components = registry.list();
  const selected = registry.require(choice.id);
  return (
    <>
      <div className="space-y-2">
        {components.map((component) => {
          const id = `${name}-${component.id}`;
          const checked = component.id === choice.id;
          return (
            <label
              key={component.id}
              htmlFor={id}
              className={
                'flex cursor-pointer gap-2.5 rounded-md border px-3 py-2.5 ' +
                (checked ? 'border-accent bg-accent-soft' : 'border-line hover:bg-sunken')
              }
            >
              <input
                id={id}
                type="radio"
                name={name}
                checked={checked}
                onChange={() => onChoose(component.id)}
                className="mt-1 size-4 shrink-0 accent-(--mk-accent)"
              />
              <span className="min-w-0 space-y-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-ink">
                  {component.label}
                  <ImplementationBadge kind={component.implementation} />
                </span>
                <span className="block text-xs text-ink-muted">{component.description}</span>
              </span>
            </label>
          );
        })}
      </div>
      {selected.params.map((spec) => {
        const value = choice.params[spec.key];
        return value === undefined ? null : (
          <ParamControl
            key={spec.key}
            spec={spec}
            value={value}
            idPrefix={`${name}-${selected.id}`}
            onChange={(next) => onParam(spec.key, next)}
          />
        );
      })}
    </>
  );
}

/**
 * Settings for one pipeline configuration. Every control is generated from
 * the registered components and their parameter specs; the result is passed
 * through resolveConfig, so the form can never produce an invalid state.
 */
export function ConfigForm({ config, onChange, defaults, idPrefix, minScoreFor }: ConfigFormProps) {
  const update = (patch: Partial<Record<Part, ComponentChoice>> & Partial<Record<SettingKey, number | undefined>>) =>
    onChange(resolveConfig(REGISTRIES, { ...config, ...patch }));
  const setParam = (part: Part, key: string, value: ParamValue) =>
    update({ [part]: { id: config[part].id, params: { ...config[part].params, [key]: value } } });
  const choose = (part: Part, id: string) => {
    if (part === 'retriever' && id !== config.retriever.id) update({ retriever: { id, params: {} }, minScore: minScoreFor?.(id) });
    else update({ [part]: { id, params: {} } });
  };
  const isDefault = JSON.stringify(config) === JSON.stringify(defaults);
  const settings = pipelineParams(REGISTRIES.retrievers.require(config.retriever.id).scoreScale);

  return (
    <form className="space-y-7" onSubmit={(event) => event.preventDefault()}>
      <Group title="Parçalama">
        <ComponentPicker
          registry={REGISTRIES.chunkers}
          choice={config.chunker}
          name={`${idPrefix}-chunker`}
          onChoose={(id) => choose('chunker', id)}
          onParam={(key, value) => setParam('chunker', key, value)}
        />
      </Group>
      <Group title="Getirim">
        <ComponentPicker
          registry={REGISTRIES.retrievers}
          choice={config.retriever}
          name={`${idPrefix}-retriever`}
          onChoose={(id) => choose('retriever', id)}
          onParam={(key, value) => setParam('retriever', key, value)}
        />
      </Group>
      <Group title="Yeniden sıralama">
        <ComponentPicker
          registry={REGISTRIES.rerankers}
          choice={config.reranker}
          name={`${idPrefix}-reranker`}
          onChoose={(id) => choose('reranker', id)}
          onParam={(key, value) => setParam('reranker', key, value)}
        />
      </Group>
      <Group title="Sunum ve değerlendirme">
        {settings.map((spec) => (
          <ParamControl
            key={spec.key}
            spec={spec}
            value={config[spec.key as SettingKey]}
            idPrefix={`${idPrefix}-pipeline`}
            onChange={(value) => update({ [spec.key]: value } as Partial<Record<SettingKey, number>>)}
          />
        ))}
      </Group>
      <Group title="Yanıt üretimi">
        <ComponentPicker
          registry={REGISTRIES.generators}
          choice={config.generator}
          name={`${idPrefix}-generator`}
          onChoose={(id) => choose('generator', id)}
          onParam={(key, value) => setParam('generator', key, value)}
        />
      </Group>
      <Button size="sm" disabled={isDefault} onClick={() => onChange(defaults)}>
        Varsayılanlara dön
      </Button>
    </form>
  );
}

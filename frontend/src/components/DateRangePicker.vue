<script setup>
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import {
  MONTH_NAMES,
  WEEKDAYS,
  buildPresets,
  buildSinglePresets,
  formatRange,
  fromIso,
  monthGrid,
  orderRange,
  shiftMonth,
  toIso,
} from '../utils/dateRange';

const props = defineProps({
  modelValue: { type: [Object, String], default: () => ({ from: '', to: '' }) },
  label: { type: String, default: 'Due date' },
  single: { type: Boolean, default: false },
  min: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  inputId: { type: String, default: '' },
  labelledby: { type: String, default: '' },
  describedby: { type: String, default: '' },
  invalid: { type: Boolean, default: false },
});
const emit = defineEmits(['update:modelValue']);

const uid = `drp-${getCurrentInstance().uid}`;

const root = ref(null);
const trigger = ref(null);
const panel = ref(null);
const isOpen = ref(false);
const draft = reactive({ from: '', to: '' });
const hover = ref('');
const view = reactive({ year: new Date().getFullYear(), month: new Date().getMonth() });
const customMode = ref(false);
const makePresets = () => (props.single ? buildSinglePresets() : buildPresets());
const presets = ref(makePresets());

const current = computed(() => {
  if (props.single) {
    const iso = typeof props.modelValue === 'string' ? props.modelValue : '';
    return { from: iso, to: iso };
  }
  return props.modelValue;
});

const todayIso = computed(() => toIso(new Date()));
const hasValue = computed(() => Boolean(current.value.from));
const triggerText = computed(() =>
  hasValue.value
    ? formatRange(current.value.from, current.value.to)
    : props.placeholder || (props.single ? 'Select a date' : 'All dates'),
);
const showLabel = computed(() => !props.labelledby);
const isBelowMin = (iso) => Boolean(props.min) && iso < props.min;

const activePresetKey = computed(() => {
  if (customMode.value) return 'custom';
  if (!draft.from) return '';
  const end = draft.to || draft.from;
  const match = presets.value.find((p) => p.from === draft.from && p.to === end);
  return match ? match.key : 'custom';
});

const yearOptions = computed(() => {
  const base = new Date().getFullYear();
  const years = [];
  for (let y = Math.min(base - 5, view.year); y <= Math.max(base + 5, view.year + 1); y += 1) years.push(y);
  return years;
});

const calendars = computed(() =>
  (props.single ? [0] : [0, 1]).map((offset) => {
    const { year, month } = shiftMonth(view, offset);
    return { offset, year, month, weeks: monthGrid(year, month) };
  }),
);

const previewEnd = computed(() => (draft.from && !draft.to ? hover.value : ''));
const bounds = computed(() => {
  if (!draft.from) return null;
  if (props.single) return { from: draft.from, to: draft.from };
  const end = draft.to || previewEnd.value || draft.from;
  return orderRange(draft.from, end);
});

function dayState(iso) {
  const b = bounds.value;
  if (!b) return {};
  return {
    'is-start': iso === b.from,
    'is-end': iso === b.to,
    'is-in-range': iso > b.from && iso < b.to,
  };
}

const draftLabel = computed(() => {
  if (props.single) return draft.from ? formatRange(draft.from) : 'Select a date';
  if (!draft.from) return 'Select a start and end date';
  return draft.to ? formatRange(draft.from, draft.to) : `${formatRange(draft.from)} \u2192 pick end date`;
});

function focusMonthOf(iso) {
  const d = iso ? fromIso(iso) : new Date();
  view.year = d.getFullYear();
  view.month = d.getMonth();
}

async function open() {
  presets.value = makePresets();
  draft.from = current.value.from || '';
  draft.to = current.value.to || '';
  customMode.value = false;
  hover.value = '';
  focusMonthOf(draft.from);
  isOpen.value = true;
  await nextTick();
  panel.value?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  (panel.value?.querySelector('.drp__preset.is-active') || panel.value?.querySelector('.drp__preset'))?.focus({ preventScroll: true });
}

function close({ restoreFocus = true } = {}) {
  isOpen.value = false;
  if (restoreFocus) trigger.value?.focus();
}

function toggle() {
  if (isOpen.value) close();
  else open();
}

function choosePreset(preset) {
  if (isBelowMin(preset.from)) return;
  customMode.value = false;
  draft.from = preset.from;
  draft.to = preset.to;
  focusMonthOf(preset.from);
}

function chooseCustom() {
  customMode.value = true;
  draft.from = '';
  draft.to = '';
  hover.value = '';
}

function pickDay(iso) {
  if (isBelowMin(iso)) return;
  customMode.value = false;
  if (props.single) {
    draft.from = iso;
    draft.to = iso;
    return;
  }
  if (!draft.from || draft.to) {
    draft.from = iso;
    draft.to = '';
    return;
  }
  const { from, to } = orderRange(draft.from, iso);
  draft.from = from;
  draft.to = to;
  hover.value = '';
}

function apply() {
  if (!draft.from) return;
  emit('update:modelValue', props.single ? draft.from : { from: draft.from, to: draft.to || draft.from });
  close();
}

const emptyValue = () => (props.single ? '' : { from: '', to: '' });

function clear() {
  emit('update:modelValue', emptyValue());
  close();
}

function clearFromTrigger() {
  emit('update:modelValue', emptyValue());
  trigger.value?.focus();
}

function setCalendarMonth(offset, patch) {
  const current = shiftMonth(view, offset);
  const next = { ...current, ...patch };
  const left = shiftMonth(next, -offset);
  view.year = left.year;
  view.month = left.month;
}

function onDocumentPointer(event) {
  if (isOpen.value && root.value && !root.value.contains(event.target)) close({ restoreFocus: false });
}

function onKeydown(event) {
  if (event.key === 'Escape' && isOpen.value) {
    event.stopPropagation();
    close();
  }
}

onMounted(() => {
  document.addEventListener('mousedown', onDocumentPointer);
  document.addEventListener('touchstart', onDocumentPointer, { passive: true });
});
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDocumentPointer);
  document.removeEventListener('touchstart', onDocumentPointer);
});

const dayLabel = (iso) =>
  fromIso(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const dayNumber = (iso) => Number(iso.slice(8));
</script>

<template>
  <div ref="root" class="drp" :class="{ 'drp--single': single }" @keydown="onKeydown">
    <span v-if="showLabel" class="drp__label" :id="`${uid}-label`">{{ label }}</span>
    <div class="drp__control" :class="{ 'is-active': hasValue, 'is-open': isOpen, 'is-invalid': invalid }">
      <button
        :id="inputId || undefined"
        ref="trigger"
        type="button"
        class="drp__trigger"
        aria-haspopup="dialog"
        :aria-expanded="isOpen"
        :aria-invalid="invalid || undefined"
        :aria-describedby="describedby || undefined"
        :aria-labelledby="`${showLabel ? `${uid}-label` : labelledby} ${uid}-value`"
        @click="toggle"
      >
        <svg class="drp__icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <path fill="currentColor" d="M6 1.5a.75.75 0 0 1 .75.75V3h6.5V2.25a.75.75 0 0 1 1.5 0V3H16A1.5 1.5 0 0 1 17.5 4.5v11A1.5 1.5 0 0 1 16 17H4a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 4 3h1.25V2.25A.75.75 0 0 1 6 1.5ZM4 8v7.5h12V8H4Z" />
        </svg>
        <span :id="`${uid}-value`" class="drp__value">{{ triggerText }}</span>
      </button>
      <button v-if="hasValue && !single" type="button" class="drp__clear-x" aria-label="Clear due date filter" @click="clearFromTrigger">
        <span aria-hidden="true">&times;</span>
      </button>
    </div>

    <div
      v-if="isOpen"
      ref="panel"
      class="drp__panel"
      :class="{ 'drp__panel--single': single }"
      role="dialog"
      :aria-label="single ? `Select ${label.toLowerCase()}` : `Select ${label.toLowerCase()} range`"
    >
      <ul class="drp__presets" aria-label="Quick ranges">
        <li v-for="preset in presets" :key="preset.key">
          <button
            type="button"
            class="drp__preset"
            :class="{ 'is-active': activePresetKey === preset.key }"
            :disabled="isBelowMin(preset.from)"
            :aria-pressed="activePresetKey === preset.key"
            @click="choosePreset(preset)"
          >
            {{ preset.label }}
          </button>
        </li>
        <li v-if="!single">
          <button
            type="button"
            class="drp__preset"
            :class="{ 'is-active': activePresetKey === 'custom' }"
            :aria-pressed="activePresetKey === 'custom'"
            @click="chooseCustom"
          >
            Custom Range
          </button>
        </li>
      </ul>

      <div class="drp__body">
        <div class="drp__calendars" @mouseleave="hover = ''">
          <section
            v-for="cal in calendars"
            :key="cal.offset"
            class="drp__cal"
            :class="{ 'drp__cal--second': cal.offset === 1 }"
            :aria-label="`${MONTH_NAMES[cal.month]} ${cal.year}`"
          >
            <header class="drp__cal-head">
              <button
                v-if="cal.offset === 0"
                type="button"
                class="drp__nav"
                aria-label="Previous month"
                @click="Object.assign(view, shiftMonth(view, -1))"
              >&lsaquo;</button>
              <span v-else class="drp__nav-spacer" aria-hidden="true" />

              <div class="drp__selects">
                <select
                  :aria-label="`Month, calendar ${cal.offset + 1}`"
                  :value="cal.month"
                  @change="setCalendarMonth(cal.offset, { month: Number($event.target.value) })"
                >
                  <option v-for="(name, idx) in MONTH_NAMES" :key="name" :value="idx">{{ name }}</option>
                </select>
                <select
                  :aria-label="`Year, calendar ${cal.offset + 1}`"
                  :value="cal.year"
                  @change="setCalendarMonth(cal.offset, { year: Number($event.target.value) })"
                >
                  <option v-for="y in yearOptions" :key="y" :value="y">{{ y }}</option>
                </select>
              </div>

              <button
                v-if="cal.offset === 1 || single"
                type="button"
                class="drp__nav"
                aria-label="Next month"
                @click="Object.assign(view, shiftMonth(view, 1))"
              >&rsaquo;</button>
              <template v-else>
                <span class="drp__nav-spacer drp__wide-only" aria-hidden="true" />
                <button
                  type="button"
                  class="drp__nav drp__narrow-only"
                  aria-label="Next month"
                  @click="Object.assign(view, shiftMonth(view, 1))"
                >&rsaquo;</button>
              </template>
            </header>

            <div class="drp__weekdays" aria-hidden="true">
              <span v-for="d in WEEKDAYS" :key="d">{{ d }}</span>
            </div>
            <div class="drp__grid" role="grid" :aria-label="`${MONTH_NAMES[cal.month]} ${cal.year}`">
              <div v-for="(week, wi) in cal.weeks" :key="wi" class="drp__week" role="row">
                <template v-for="(iso, di) in week" :key="di">
                  <span v-if="!iso" class="drp__day drp__day--blank" role="gridcell" />
                  <span v-else role="gridcell" class="drp__cell">
                    <button
                      type="button"
                      class="drp__day"
                      :class="[dayState(iso), { 'is-today': iso === todayIso }]"
                      :disabled="isBelowMin(iso)"
                      :aria-label="dayLabel(iso)"
                      :aria-pressed="iso === draft.from || iso === draft.to"
                      :aria-current="iso === todayIso ? 'date' : undefined"
                      @click="pickDay(iso)"
                      @mouseenter="hover = iso"
                      @focus="hover = iso"
                    >{{ dayNumber(iso) }}</button>
                  </span>
                </template>
              </div>
            </div>
          </section>
        </div>

        <footer class="drp__footer">
          <p class="drp__summary" aria-live="polite">{{ draftLabel }}</p>
          <div class="drp__buttons">
            <button type="button" class="btn btn--ghost btn--small" @click="clear">Clear</button>
            <button type="button" class="btn btn--primary btn--small" :disabled="!draft.from" @click="apply">Apply</button>
          </div>
        </footer>
      </div>
    </div>
  </div>
</template>

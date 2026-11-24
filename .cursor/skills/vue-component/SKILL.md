---
name: vue-component
description: >-
  Creates and edits Vue 3 single-file components in a fixed order: template,
  script lang="ts" setup, then scoped style. CSS is native CSS. Nesting is
  allowed. Do not use SCSS or SASS unless the task requires them. Use when
  you add, edit, or style a Vue component or a .vue file.
---

# Vue component

Apply these rules when you create or edit a Vue component. Put the file in the directory from the `code-structure` skill.

Components follow the single file components convention.
CSS must be scoped.
Native CSS; no SCSS, SASS or whatsoever unless necessary.
CSS nesting is allowed.

Components must have the following structure:

```vue
<template>
	<!-- things go here -->
</template>

<script lang="ts" setup>
// TypeScript goes here
</script>

<style scoped>
/* CSS goes here */
</style>
```

If no CSS is required, omit the `<style>` block.
If no TypeScript is required, omit the `<script>` block.

Keep that block order. Do not add a `lang` attribute on `<style>` unless the task requires SCSS or SASS.

Report in STE100. Follow the `asd-ste100` skill for that report.

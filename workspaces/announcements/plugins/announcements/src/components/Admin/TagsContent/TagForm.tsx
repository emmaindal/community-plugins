/*
 * Copyright 2025 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import { useState, type FormEvent } from 'react';
import { useAnnouncementsTranslation } from '@backstage-community/plugin-announcements-react';
import {
  Box,
  Button,
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  Grid,
  TextField,
} from '@backstage/ui';

export type TagFormProps = {
  onSubmit: (data: { title: string }) => void;
  onCancel: () => void;
  initialData?: { title: string };
};

export const TagForm = ({
  onSubmit,
  onCancel,
  initialData = { title: '' },
}: TagFormProps) => {
  const { t } = useAnnouncementsTranslation();
  const [form, setForm] = useState<{ title: string }>(initialData);

  const handleChange = (value: string) => {
    setForm({
      ...form,
      title: value,
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          {initialData.title ? t('tagsForm.editTag') : t('tagsForm.newTag')}
        </CardHeader>
        <CardBody>
          <Grid.Root columns={{ sm: '12' }} gap="6">
            <Grid.Item colSpan={{ sm: '12' }}>
              <TextField
                isRequired
                id="title"
                label={t('tagsForm.titleLabel')}
                value={form.title}
                onChange={handleChange}
              />
            </Grid.Item>
          </Grid.Root>
        </CardBody>
        <CardFooter>
          <Box style={{ display: 'flex', gap: 'var(--bui-space-2)' }}>
            <Button onClick={onCancel} variant="secondary">
              {t('admin.tagsContent.cancelButton')}
            </Button>
            <Button type="submit" isDisabled={!form.title} variant="primary">
              {t('tagsForm.submit')}
            </Button>
          </Box>
        </CardFooter>
      </Card>
    </form>
  );
};

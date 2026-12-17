'use client';

import * as React from 'react';
import { Icon } from '#/shared/Icon';
import {
  faCircle,
  faLocationDot,
  faPen,
} from '@fortawesome/free-solid-svg-icons';
import { format, isBefore } from 'date-fns';
import { de } from 'date-fns/locale';
import {
  ArticleModel,
  ArticlePreviewModel,
  ID,
  UserPreviewModel,
} from '#/model';
import { useCurrentUser } from '#/util/user/useCurrentUser';
import { Article, User } from '#/util/model';
import { useMutation } from '@apollo/client/react';
import { Article as ArticleUtil } from '#/util/model/Article';
import {
  Button,
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  Input,
  Tag,
} from '@lotta-schule/hubert';
import { SelectFileOverlay } from '#/shared/edit/SelectFileOverlay';
import { PlaceholderImage } from '#/shared/placeholder/PlaceholderImage';
import { TagsSelect } from '../editor/TagsSelect';
import { AuthorAvatarsList } from '#/article/authorAvatarsList/AuthorAvatarsList';
import { ResponsiveImage } from '#/util/image/ResponsiveImage';
import { TagDetailsDialog } from '#/article/tagDetailsDialog';
import { UserArticlesDialog } from '#/profile/userArticlesDialog';
import Link from 'next/link.js';
import clsx from 'clsx';

import ToggleArticlePinMutation from '#/api/mutation/ToggleArticlePin.graphql';

import styles from './ArticlePreview.module.scss';

interface ArticlePreviewProps<A extends ArticlePreviewModel> {
  article: A;
  disableLink?: boolean;
  onUpdateArticle?: (article: A) => void;
  disableEdit?: boolean;
  disablePin?: boolean;
  limitedHeight?: boolean;
  isEmbedded?: boolean;
  layout?: 'standard' | 'densed' | '2-columns' | 'card';
  /** highlights the article as a large teaser (only for the `card` layout) */
  isHero?: boolean;
  loadImageEagerly?: boolean;
}

// Generic over the article shape so the same component serves both preview lists
// (preview-query shape — light authors, no `onUpdateArticle`) and in-place editing
// (full `ArticleModel`, `onUpdateArticle` receiving the same full shape it spreads).
const ArticlePreviewComponent = <A extends ArticlePreviewModel>({
  article,
  disableLink,
  disableEdit,
  disablePin,
  isEmbedded,
  layout,
  isHero,
  loadImageEagerly,
  onUpdateArticle,
}: ArticlePreviewProps<A>) => {
  const isCardLayout = layout === '2-columns' || layout === 'card';
  const currentUser = useCurrentUser();

  const [selectedTag, setSelectedTag] = React.useState<string | null>(null);
  const [selectedUser, setSelectedUser] =
    React.useState<UserPreviewModel | null>(null);

  const selectedUsers = React.useMemo(
    () =>
      selectedUser && [
        selectedUser,
        ...article.users.filter(({ id }) => id !== selectedUser?.id),
      ],
    [selectedUser, article]
  );

  const showEditSection =
    User.canEditArticle(currentUser, article) || User.isAdmin(currentUser);

  const [isSelfRemovalDialogOpen, setIsSelfRemovalDialogOpen] =
    React.useState(false);

  const [toggleArticlePin, { data: toggledPinData }] = useMutation<
    { article: ArticleModel },
    { id: ID }
  >(ToggleArticlePinMutation);
  // `article` is what the page was loaded with: after toggling, show the new state
  const isPinnedToTop =
    toggledPinData?.article.isPinnedToTop ?? article.isPinnedToTop;

  const maybeLinked = (content: any) =>
    disableLink ? (
      content
    ) : (
      <Link
        href={Article.getPath(article)}
        color={'inherit'}
        style={{ textDecoration: 'none' }}
        className={styles.link}
      >
        {content ?? ''}
      </Link>
    );

  return (
    <>
      <Box
        className={clsx(styles.root, {
          [styles.twoColumns]: isCardLayout,
          [styles.card]: layout === 'card',
          [styles.hero]: layout === 'card' && isHero,
          [styles.densed]: layout === 'densed',
          [styles.isEmbedded]: isEmbedded,
          [styles.emptyDescriptionText]: !onUpdateArticle && !article.preview,
        })}
        data-testid="ArticlePreview"
      >
        <div className={styles.containerGrid}>
          <div className={styles.imageGridItem}>
            {!!onUpdateArticle && (
              <SelectFileOverlay
                allowDeletion
                style={{ width: '100%' }}
                label={'Vorschaubild ändern'}
                description={'[opt. Größe 1200x800]'}
                onSelectFile={(previewImageFile) =>
                  onUpdateArticle({
                    ...article,
                    previewImageFile,
                  })
                }
              >
                {
                  <ResponsiveImage
                    lazy
                    animateOnLoad
                    sizes="auto"
                    className={styles.previewImage}
                    file={article?.previewImageFile ?? undefined}
                    format="articlepreview"
                    alt={`Vorschaubild zu ${article.title}`}
                    fallback={
                      <PlaceholderImage aspectRatio={3 / 2} width={'100%'} />
                    }
                  />
                }
              </SelectFileOverlay>
            )}
            {!onUpdateArticle &&
              maybeLinked(
                <ResponsiveImage
                  className={styles.previewImage}
                  file={article.previewImageFile ?? undefined}
                  format="articlepreview"
                  lazy={!loadImageEagerly}
                  animateOnLoad
                  sizes="auto"
                  alt={`Vorschaubild zu ${article.title}`}
                />
              )}
          </div>
          <div className={styles.titleGridItem}>
            {!!onUpdateArticle && (
              <Input
                inline
                value={article.title}
                onChange={(e) => {
                  onUpdateArticle({
                    ...article,
                    title: (e.target as HTMLInputElement).value,
                  });
                }}
                className={styles.title}
                aria-label={'Titel des Beitrags'}
              />
            )}
            {!onUpdateArticle && (
              <div className={styles.title} role={'heading'} aria-level={1}>
                {!isEmbedded &&
                  currentUser?.lastSeen &&
                  isBefore(
                    new Date(currentUser.lastSeen),
                    new Date(article.updatedAt)
                  ) && (
                    <span data-testid={'updated-dot'} role={'presentation'}>
                      <Icon
                        icon={faCircle}
                        fontSize={'inherit'}
                        className={styles.hasUpdateDot}
                      />
                    </span>
                  )}
                {maybeLinked(article.title)}
              </div>
            )}
          </div>
          <div className={styles.previewGridItem}>
            {!!onUpdateArticle && (
              <Input
                multiline
                inline
                placeholder={
                  'Füge dem Beitrag einen kurzen Vorschautext hinzu.'
                }
                maxLength={140}
                value={article.preview ?? ''}
                onChange={(e) => {
                  onUpdateArticle({
                    ...article,
                    preview: (e.target as HTMLTextAreaElement).value,
                  });
                }}
                className={styles.previewSection}
                aria-label={'Article preview text'}
              />
            )}
            {!onUpdateArticle && (
              <div
                className={styles.previewSection}
                aria-label={'Article preview Text'}
              >
                {article.preview}
              </div>
            )}
          </div>
          {!isCardLayout && (
            <div className={styles.tagsGridItem}>
              {!!onUpdateArticle && (
                <TagsSelect
                  value={article.tags ?? []}
                  onChange={(tags) => {
                    onUpdateArticle({ ...article, tags });
                  }}
                />
              )}
              {!onUpdateArticle &&
                article.tags?.map((tag) => (
                  <Tag key={tag} onClick={() => setSelectedTag(tag)}>
                    {tag}
                  </Tag>
                ))}
            </div>
          )}
          <div className={styles.dateGridItem}>
            <time
              className={clsx(styles.date, 'dt-updated')}
              dateTime={article.updatedAt}
            >
              {format(new Date(article.updatedAt), 'P', {
                locale: de,
              }) + ' '}
            </time>
          </div>
          <div className={styles.authorsGridItem}>
            <AuthorAvatarsList
              max={onUpdateArticle ? Infinity : undefined}
              users={article.users}
              className={styles.authorAvatarsList}
              onUpdate={
                onUpdateArticle
                  ? (users) => {
                      if (
                        users.length === article.users.length - 1 &&
                        article.users.find((u) => u.id === currentUser!.id) &&
                        !users.find((u) => u.id === currentUser!.id)
                      ) {
                        setIsSelfRemovalDialogOpen(true);
                      } else {
                        onUpdateArticle({
                          ...article,
                          users,
                        });
                      }
                    }
                  : undefined
              }
              onClick={setSelectedUser}
            />
            <Dialog
              open={isSelfRemovalDialogOpen}
              title={'Dich selbst aus dem Beitrag entfernen'}
            >
              <DialogContent>
                <p>
                  Möchtest du dich selbst wirklich aus dem Beitrag "
                  {article.title}" entfernen?
                </p>
                <p>
                  Du wirst den Beitrag dann nicht mehr bearbeiten können und
                  übergibst die Rechte den anderen Autoren oder Administratoren
                  der Seite
                </p>
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setIsSelfRemovalDialogOpen(false)}>
                  abbrechen
                </Button>
                <Button
                  color={'secondary'}
                  onClick={() => {
                    onUpdateArticle!({
                      ...article,
                      users: article.users.filter(
                        (articleUser) => articleUser.id !== currentUser?.id
                      ),
                    });
                    setIsSelfRemovalDialogOpen(false);
                  }}
                >
                  endgültig entfernen
                </Button>
              </DialogActions>
            </Dialog>
          </div>
          <div className={styles.editGridItem}>
            {showEditSection && (
              <div className={styles.buttonSection}>
                {User.canEditArticle(currentUser, article) && !disableEdit && (
                  <Link
                    href={ArticleUtil.getPath(article, {
                      edit: true,
                    })}
                    passHref
                    legacyBehavior
                  >
                    <Button
                      aria-label="Beitrag bearbeiten"
                      className={clsx(styles.editButton, 'edit-button')}
                      icon={<Icon icon={faPen} size={'lg'} />}
                    />
                  </Link>
                )}
                {User.isAdmin(currentUser) && !disablePin && (
                  <Button
                    aria-label="Beitrag an der Kategorie anpinnen"
                    aria-pressed={!!isPinnedToTop}
                    className={clsx(styles.pinButton, {
                      [styles.active]: isPinnedToTop,
                    })}
                    onClick={() =>
                      toggleArticlePin({ variables: { id: article.id } })
                    }
                    icon={<Icon icon={faLocationDot} size={'lg'} />}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </Box>
      {!isCardLayout && selectedTag && (
        <TagDetailsDialog
          tag={selectedTag}
          onRequestClose={() => setSelectedTag(null)}
        />
      )}
      {selectedUsers && (
        <UserArticlesDialog
          users={selectedUsers}
          onRequestClose={() => setSelectedUser(null)}
        />
      )}
    </>
  );
};

export const ArticlePreview = React.memo(
  ArticlePreviewComponent
) as typeof ArticlePreviewComponent & { displayName?: string };
ArticlePreview.displayName = 'ArticlePreview';

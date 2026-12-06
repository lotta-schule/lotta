'use client';
import * as React from 'react';
import { faCirclePlus, faCommentDots } from '@fortawesome/free-solid-svg-icons';
import {
  faComments,
  faFolder,
  faUser,
} from '@fortawesome/free-regular-svg-icons';
import {
  faMagnifyingGlass,
  faShieldHalved,
  faClipboardList,
  faArrowRightFromBracket,
  faPuzzlePiece,
} from '@fortawesome/free-solid-svg-icons';
import {
  Badge,
  Dialog,
  DialogContent,
  NavigationButton,
  MenuButton,
  Item,
} from '@lotta-schule/hubert';
import { useQuery } from '@apollo/client/react';
import { Icon } from '#/shared/Icon';
import { ArticleModel, WidgetModel, WidgetModelType } from '#/model';
import { useCurrentUser } from '#/util/user/useCurrentUser';
import { Article, User } from '#/util/model';
import { LoginDialog } from '#/shared/dialog/login';
import { RegisterDialog } from '#/shared/dialog/RegisterDialog';
import { FeedbackDialog } from '#/shared/dialog/FeedbackDialog';
import { useNewFeedbackCount } from '#/util/feedback';
import { CreateArticleDialog } from '#/shared/dialog/CreateArticleDialog';
import { CurrentUserAvatar } from '#/shared/userAvatar/UserAvatar';
import { useRouter } from 'next/navigation.js';
import { redirectTo } from '#/util/browserLocation';
import { useTenant } from '#/util/tenant/useTenant';
import { useTranslation } from 'react-i18next';
import Link from 'next/link.js';
import clsx from 'clsx';
import { Widget } from '#/category/widgets/Widget';
import { iconNameMapping } from '#/category/widgets/WidgetIcon';

import GetUnpublishedArticlesQuery from '#/api/query/GetUnpublishedArticlesQuery.graphql';
import GetWidgetsQuery from '#/api/query/GetWidgetsQuery.graphql';

import styles from './UserNavigation.module.scss';

export const UserNavigation = React.memo(() => {
  const { t } = useTranslation();
  const currentUser = useCurrentUser();
  const tenant = useTenant();

  const router = useRouter();
  const { data: unpublishedArticlesData } = useQuery<{
    articles: ArticleModel[];
  }>(GetUnpublishedArticlesQuery, {
    skip: !User.isAdmin(currentUser),
  });
  const { data: widgetsData } = useQuery<{ widgets: WidgetModel[] }>(
    GetWidgetsQuery,
    { skip: !currentUser }
  );
  const widgets = React.useMemo(
    () =>
      (widgetsData?.widgets ?? []).filter(
        (widget) => widget.type !== WidgetModelType.UserNavigationMobile
      ),
    [widgetsData]
  );
  const newMessagesBadgeNumber = currentUser?.unreadMessages ?? 0;

  const newFeedbackBadgeNumber = useNewFeedbackCount();

  const [loginModalIsOpen, setLoginModalIsOpen] = React.useState(false);
  const [feedbackModalIsOpen, setFeedbackModalIsOpen] = React.useState(false);
  const [registerModalIsOpen, setRegisterModalIsOpen] = React.useState(false);
  const [createArticleModalIsOpen, setCreateArticleModalIsOpen] =
    React.useState(false);
  const [selectedWidget, setSelectedWidget] =
    React.useState<WidgetModel | null>(null);

  const unpublishedBadgeNumber = unpublishedArticlesData?.articles.filter(
    (article) => !article.readyToPublish || !article.published
  ).length;

  const onAction = React.useCallback(
    (action: React.Key) => {
      switch (action) {
        case 'profile':
          router.push('/profile');
          return;
        case 'files':
          router.push('/profile/files');
          return;
        case 'own-articles':
          router.push('/profile/articles');
          return;
        case 'feedback':
          setFeedbackModalIsOpen(true);
          return;
        case 'administration':
          router.push('/admin');
          return;
        case 'unpublished':
          router.push('/unpublished');
          return;
        case 'logout':
          redirectTo('/auth/logout');
          return;
        case 'new-article':
          setCreateArticleModalIsOpen(true);
          return;
        case 'search':
          router.push('/search');
          return;
        case 'messages':
          router.push('/messaging');
          return;
      }

      if (typeof action === 'string' && action.startsWith('widget-')) {
        const widget = widgets.find(({ id }) => `widget-${id}` === action);
        if (widget) {
          setSelectedWidget(widget);
        }
      }
    },
    [router, widgets]
  );

  const nav = React.useMemo(() => {
    if (currentUser) {
      return (
        <div className={styles.loggedInContainer}>
          <nav>
            <MenuButton
              title={'Nutzermenü öffnen'}
              placement={'bottom-end'}
              buttonProps={{
                icon: <CurrentUserAvatar size={40} />,
                variant: 'borderless',
                className: styles.accountMenuButton,
                'data-testid': 'UserMenuButton',
              }}
              onAction={onAction}
            >
              {[
                ...widgets.map((widget) => (
                  <Item key={`widget-${widget.id}`} textValue={widget.title}>
                    <span className={styles.marginaliaIcon}>
                      <Icon
                        className={styles.marginaliaIconGraphic}
                        icon={
                          iconNameMapping[
                            widget.configuration?.icon?.iconName ?? ''
                          ] ?? faPuzzlePiece
                        }
                        color="secondary"
                        size="1x"
                      />
                      {widget.configuration?.icon?.overlayText && (
                        <span
                          className={styles.marginaliaIconText}
                          style={{
                            color:
                              widget.configuration.icon.overlayTextColor ===
                              'primary'
                                ? 'rgb(var(--lotta-primary-color))'
                                : widget.configuration.icon.overlayTextColor ===
                                    'secondary'
                                  ? 'rgb(var(--lotta-text-color))'
                                  : 'rgb(var(--lotta-box-background-color))',
                          }}
                        >
                          {widget.configuration.icon.overlayText}
                        </span>
                      )}
                    </span>
                    {widget.title}
                  </Item>
                )),
                <Item key={'new-article'} textValue={t('new article')}>
                  <Icon icon={faCirclePlus} color="secondary" />
                  {t('new article')}
                </Item>,
                <Item key={'search'} textValue={t('search')}>
                  <Icon icon={faMagnifyingGlass} color="secondary" />
                  {t('search')}
                </Item>,
                <Item key={'messages'} textValue={t('messages')}>
                  <Icon icon={faComments} color="secondary" />
                  {t('messages')}
                  <Badge value={newMessagesBadgeNumber} />
                </Item>,
                <Item key={'profile'} textValue={t('my profile')}>
                  <Icon icon={faUser} color="secondary" />
                  {t('my profile')}
                </Item>,
                <Item key={'files'} textValue={'Meine Dateien und Medien'}>
                  <Icon icon={faFolder} color="secondary" />
                  {t('my files and media')}
                </Item>,
                <Item key={'own-articles'} textValue={'Meine Beiträge'}>
                  <Icon icon={faClipboardList} color="secondary" />
                  {t('my articles')}
                </Item>,
                <Item key={'feedback'} textValue={'Feedback'}>
                  <Icon icon={faCommentDots} color="secondary" />
                  {t('feedback')}
                </Item>,
                ...(User.isAdmin(currentUser)
                  ? [
                      <Item
                        key={'administration'}
                        textValue={'Seite administration'}
                      >
                        <Icon icon={faShieldHalved} color="secondary" />
                        <span>
                          {t('administrate page')}
                          <Badge
                            value={newFeedbackBadgeNumber}
                            data-testid="FeedbackBadge"
                          />
                        </span>
                      </Item>,
                      <Item
                        key={'unpublished'}
                        textValue={'Beiträge freigeben'}
                      >
                        <Icon icon={faClipboardList} color="secondary" />
                        <span>
                          {t('publish articles')}
                          <Badge value={unpublishedBadgeNumber} />
                        </span>
                      </Item>,
                    ]
                  : []),
                <Item key={'logout'} textValue={'Abmelden'}>
                  <Icon icon={faArrowRightFromBracket} color="secondary" />
                  {t('logout')}
                </Item>,
              ]}
            </MenuButton>
            <CreateArticleDialog
              isOpen={createArticleModalIsOpen}
              onAbort={() => setCreateArticleModalIsOpen(false)}
              onConfirm={(article) => {
                setCreateArticleModalIsOpen(false);
                router.push(Article.getPath(article, { edit: true }));
              }}
            />
            <Dialog
              open={!!selectedWidget}
              onRequestClose={() => setSelectedWidget(null)}
              title={selectedWidget?.title ?? ''}
              className={styles.marginaliaDialog}
            >
              {selectedWidget && (
                <DialogContent>
                  <Widget widget={selectedWidget} />
                </DialogContent>
              )}
            </Dialog>
          </nav>
        </div>
      );
    } else {
      return (
        <nav className={styles.loggedOutContainer}>
          <NavigationButton
            secondary
            onClick={() => setLoginModalIsOpen(true)}
            label={t('login')}
            className={clsx('secondary', 'small')}
          ></NavigationButton>
          {tenant?.configuration.isEmailRegistrationEnabled !== false && (
            <NavigationButton
              secondary
              onClick={() => setRegisterModalIsOpen(true)}
              label={t('register')}
              className={clsx('secondary', 'small')}
            ></NavigationButton>
          )}
          <Link href={'/search'} passHref legacyBehavior>
            <NavigationButton
              secondary
              onClick={() => router.push('/search')}
              label={t('search')}
              className={clsx('secondary', 'small')}
            ></NavigationButton>
          </Link>
          <RegisterDialog
            isOpen={registerModalIsOpen}
            onRequestClose={() => {
              setRegisterModalIsOpen(false);
            }}
          />
        </nav>
      );
    }
  }, [
    t,
    currentUser,
    tenant,
    newMessagesBadgeNumber,
    newFeedbackBadgeNumber,
    unpublishedBadgeNumber,
    createArticleModalIsOpen,
    registerModalIsOpen,
    onAction,
    router,
    widgets,
    selectedWidget,
  ]);

  return (
    <div className={styles.root}>
      {nav}
      <LoginDialog
        isOpen={loginModalIsOpen}
        onRequestClose={() => {
          setLoginModalIsOpen(false);
        }}
      />
      <FeedbackDialog
        isOpen={feedbackModalIsOpen}
        onRequestClose={() => {
          setFeedbackModalIsOpen(false);
        }}
      />
    </div>
  );
});
UserNavigation.displayName = 'UserNavigation';

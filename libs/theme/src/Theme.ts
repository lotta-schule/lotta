export type Theme = {
  primaryColor: string;
  navigationBackgroundColor: string;
  navigationContrastTextColor: string;
  errorColor: string;
  successColor: string;
  disabledColor: string;
  textColor: string;
  primaryContrastTextColor: string;
  labelTextColor: string;
  boxBackgroundColor: string;
  pageBackgroundColor: string;
  dividerColor: string;
  highlightColor: string;
  bannerBackgroundColor: string;
  accentGreyColor: string;

  spacing: string;
  borderRadius: string;

  /**
   * `boxed`: page is limited to a maximum width (default).
   * `full`: page uses the whole viewport width.
   */
  layoutMode: 'boxed' | 'full';

  backgroundImageOpacity: number;

  textFontFamily: string;
  titleFontFamily: string;

  /* component-specific styles */
  badgeBackgroundColor: string;
  badgeTextColor: string;
};

export interface ReactApplicationProjectGeneratorSchema {
  /**
   * The directory where the application will be created.
   */
  directory: string;

  /**
   * Optional name override. If not provided, derived from directory.
   */
  name?: string;
}

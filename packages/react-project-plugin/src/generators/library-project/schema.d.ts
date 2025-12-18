export interface ReactLibraryProjectGeneratorSchema {
  /**
   * The directory where the library will be created.
   */
  directory: string;

  /**
   * Optional name override. If not provided, derived from directory.
   */
  name?: string;
}

/* eslint-disable */
import { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type Mode =
  | 'air'
  | 'bicycle'
  | 'bus'
  | 'cableway'
  | 'car'
  | 'carpool'
  | 'coach'
  | 'foot'
  | 'funicular'
  | 'lift'
  | 'metro'
  | 'monorail'
  | 'rail'
  | 'scooter'
  | 'snowAndIce'
  | 'taxi'
  | 'tram'
  | 'trolleybus'
  | 'water';

export type Severity =
  /** Situation has no impact on trips. */
  | 'noImpact'
  /** Situation has an impact on trips (default). Used for SIRI severities `normal` and `undefined`. */
  | 'normal'
  /** Situation has a severe impact on trips. */
  | 'severe'
  /** Situation has a slight impact on trips. */
  | 'slight'
  /** Severity is undefined. */
  | 'undefined'
  /** Situation has unknown impact on trips. */
  | 'unknown'
  /** Situation has a very severe impact on trips. */
  | 'verySevere'
  /** Situation has a very slight impact on trips. */
  | 'verySlight';

export type PlanTripQueryVariables = Exact<{
  from: string;
  to: string;
  dateTime?: string | null | undefined;
  num?: number | null | undefined;
}>;


export type PlanTripQuery = { trip: { tripPatterns: Array<{ expectedStartTime: string, expectedEndTime: string, duration: number | null, walkDistance: number | null, legs: Array<{ mode: Mode, distance: number, aimedStartTime: string, expectedStartTime: string, aimedEndTime: string, expectedEndTime: string, realtime: boolean, fromPlace: { name: string | null, quay: { publicCode: string | null } | null }, toPlace: { name: string | null, quay: { publicCode: string | null } | null }, line: { publicCode: string | null, name: string | null } | null, authority: { name: string } | null, situations: Array<{ id: string, severity: Severity | null, summary: Array<{ value: string, language: string | null }>, description: Array<{ value: string, language: string | null }> }> }> }> } };

export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}

export const PlanTripDocument = new TypedDocumentString(`
    query PlanTrip($from: String!, $to: String!, $dateTime: DateTime, $num: Int) {
  trip(
    from: {place: $from}
    to: {place: $to}
    dateTime: $dateTime
    numTripPatterns: $num
  ) {
    tripPatterns {
      expectedStartTime
      expectedEndTime
      duration
      walkDistance
      legs {
        mode
        distance
        aimedStartTime
        expectedStartTime
        aimedEndTime
        expectedEndTime
        realtime
        fromPlace {
          name
          quay {
            publicCode
          }
        }
        toPlace {
          name
          quay {
            publicCode
          }
        }
        line {
          publicCode
          name
        }
        authority {
          name
        }
        situations {
          id
          severity
          summary {
            value
            language
          }
          description {
            value
            language
          }
        }
      }
    }
  }
}
    `) as unknown as TypedDocumentString<PlanTripQuery, PlanTripQueryVariables>;
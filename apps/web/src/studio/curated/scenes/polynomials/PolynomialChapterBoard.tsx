import {ConstructPolynomialBoard} from './ConstructPolynomialBoard'
import {DegreeCoefficientsBoard} from './DegreeCoefficientsBoard'
import {FactorisationBoard} from './FactorisationBoard'
import {LikeTermsBoard} from './LikeTermsBoard'
import {LinearGraphBoard} from './LinearGraphBoard'
import {QuadraticZerosBoard} from './QuadraticZerosBoard'
import {SubstitutionBoard} from './SubstitutionBoard'
import {SumProductBoard} from './SumProductBoard'
import type {BoardPlaybackProps} from './BoardPrimitives'

export type PolynomialChapterBoardProps = BoardPlaybackProps & {
  /** 0-based topic index matching NCERT Class 10 Chapter 2 Polynomials (0..8). */
  topicIndex: number
}

/**
 * Maps each NCERT Class 10 Polynomials chapter topic to its progressive visual teaching board
 * using the shared playback progress contract ({stage, progress, reveal, target, selected, paused, onPoint}).
 */
export function PolynomialChapterBoard({topicIndex, stage, ...rest}: PolynomialChapterBoardProps) {
  switch (topicIndex) {
    // 2.1 Degree and coefficients: stage 0-1 combine like terms, stage 2 identify degree & coefficients
    case 0:
      if (stage !== undefined && stage >= 2) {
        return <DegreeCoefficientsBoard a={2} b={2} c={5} stage={2} {...rest}/>
      }
      return (
        <LikeTermsBoard
          fnName="p(x)"
          stage={stage === undefined ? 2 : Math.min(2, stage)}
          {...rest}
        />
      )

    // 2.1 What makes a zero?: p(1) = 9 != 0 (stages 0-1), then q(2) = 0 (stages 2-3)
    case 1:
      if (stage !== undefined && stage <= 1) {
        return <SubstitutionBoard fnName="p" a={2} b={2} c={5} inputValue={1} stage={stage === 0 ? 0 : 2} {...rest}/>
      }
      return (
        <SubstitutionBoard
          fnName="q"
          a={1}
          b={0}
          c={-4}
          inputValue={2}
          stage={stage === undefined ? undefined : stage === 2 ? 1 : 2}
          {...rest}
        />
      )

    // 2.2 From an equation to a line: y = 2x - 6 -> (3, 0)
    case 2:
      return <LinearGraphBoard m={2} c={-6} xMin={-1} xMax={5} stage={stage} {...rest}/>

    // 2.2 Count distinct zeroes: two, one, and no real zeros
    case 4:
      return <QuadraticZerosBoard mode="compare" stage={stage} {...rest}/>

    // 2.3 Sum and product (quadratic)
    case 5:
      return (
        <SumProductBoard
          a={1}
          b={-5}
          c={6}
          expandedLabel="(x − 2)(x − 3) = x² − 5x + 6"
          stage={stage === undefined ? undefined : Math.min(2, stage)}
          {...rest}
        />
      )

    // 2.3 Build a polynomial from alpha = -1, beta = 4
    case 6:
      return (
        <ConstructPolynomialBoard
          alpha={-1}
          beta={4}
          stage={stage === undefined ? undefined : Math.min(3, stage + 1)}
          {...rest}
        />
      )

    // 2.3 Three zeroes (cubic with alternating signs)
    case 7:
      return (
        <SumProductBoard
          a={1}
          b={-6}
          c={11}
          d={-6}
          expandedLabel="(x − 1)(x − 2)(x − 3) = x³ − 6x² + 11x − 6"
          stage={stage === undefined ? undefined : stage <= 1 ? 0 : stage <= 3 ? 1 : 2}
          {...rest}
        />
      )

    // 2.4 Chapter review: p(x) = x² - x - 12 = (x - 4)(x + 3)
    case 8:
      if (stage !== undefined && stage <= 1) {
        return <SubstitutionBoard fnName="p" a={1} b={-1} c={-12} inputValue={4} stage={stage === 0 ? 0 : 2} {...rest}/>
      }
      return (
        <FactorisationBoard
          r1={4}
          r2={-3}
          stage={stage === undefined ? undefined : stage === 2 ? 2 : 3}
          {...rest}
        />
      )

    default:
      return <QuadraticZerosBoard mode="two" stage={stage} {...rest}/>
  }
}

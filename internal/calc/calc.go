package calc

import (
	"errors"
	"math"
)

var (
	ErrInvalidOperator   = errors.New("invalid operator")
	ErrDivisionByZero    = errors.New("division by zero")
	ErrNegativeSqrtInput = errors.New("cannot calculate square root of a negative number")
	ErrInvalidDomain     = errors.New("input is outside the function domain")
)

func Compute(left, right float64, op string) (float64, error) {
	switch op {
	case "+":
		return finiteResult(left + right)
	case "-":
		return finiteResult(left - right)
	case "*":
		return finiteResult(left * right)
	case "/":
		if right == 0 {
			return 0, ErrDivisionByZero
		}
		return finiteResult(left / right)
	case "square":
		return finiteResult(left * left)
	case "sqrt":
		if left < 0 {
			return 0, ErrNegativeSqrtInput
		}
		return finiteResult(math.Sqrt(left))
	case "cube":
		return finiteResult(left * left * left)
	case "cbrt":
		return finiteResult(math.Cbrt(left))
	case "pow":
		return finiteResult(math.Pow(left, right))
	case "%":
		if right == 0 {
			return 0, ErrDivisionByZero
		}
		return finiteResult(math.Mod(left, right))
	case "sin":
		return finiteResult(math.Sin(left))
	case "cos":
		return finiteResult(math.Cos(left))
	case "tan":
		return finiteResult(math.Tan(left))
	case "ln":
		if left <= 0 {
			return 0, ErrInvalidDomain
		}
		return finiteResult(math.Log(left))
	case "log":
		if left <= 0 {
			return 0, ErrInvalidDomain
		}
		return finiteResult(math.Log10(left))
	case "exp":
		return finiteResult(math.Exp(left))
	case "inverse":
		if left == 0 {
			return 0, ErrDivisionByZero
		}
		return finiteResult(1 / left)
	default:
		return 0, ErrInvalidOperator
	}
}

func finiteResult(value float64) (float64, error) {
	if math.IsNaN(value) || math.IsInf(value, 0) {
		return 0, ErrInvalidDomain
	}
	return value, nil
}
